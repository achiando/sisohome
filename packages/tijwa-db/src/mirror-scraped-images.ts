import { readFileSync } from "node:fs"
import fs from "node:fs/promises"
import path from "node:path"
import { createHash } from "node:crypto"
import dotenv from "dotenv"
import sharp from "sharp"

import { Prisma } from "../generated/prisma/client"

/**
 * Usage:
 *   mirror-scraped-images.ts                 mirror every pending row
 *   mirror-scraped-images.ts --limit 3       process at most 3 rows (test)
 *   mirror-scraped-images.ts --slug <slug>   process only this row
 *   mirror-scraped-images.ts --force         re-upload, ignore skip rules
 *   mirror-scraped-images.ts --concurrency 8 parallel rows (default 6)
 *   mirror-scraped-images.ts --dry-run       print the plan only (no network/DB/JSON writes)
 *
 * Phase 5 / D2: downloads every distinct imageUrls[] entry of
 * data/seed-scraped.json (dedupe host+path), normalizes with sharp
 * (max edge 1000px, JPEG q78, EXIF stripped, alpha flattened white),
 * uploads signed to Cloudinary as public_id diy/seed/<slug> (image 1),
 * diy/seed/<slug>_2, diy/seed/<slug>_3… (underscore separator — kebab
 * slugs never contain "_", so slot pids cannot collide with another
 * product's pid). Writes images[] back to seed-scraped.json AND to
 * diy_products.images (batched raw SQL). Downloads live only in memory:
 * nothing is ever written to disk, nothing lands in apps/diy/public/seed/.
 *
 * Idempotency: skip a row when it already holds >= expected count of
 * res.cloudinary.com URLs, or when imageFallback is set and >= 1 image
 * exists (dead vendor URLs are not retried). Partial rows resume with
 * only the missing slots. imageFallback=true rows with 0 images retry the
 * Wikimedia/Openverse path only (vendor phase skipped). Every vendor URL
 * dead (or no imageUrls at all) → Wikimedia/Openverse by imageQuery
 * through the same download→upload→discard path; still nothing → keep the
 * /seed/<slug>.jpg placeholder (no flag, retried next run) and list it in
 * the report. Report: data/mirror-report.md.
 */

const argv = process.argv.slice(2)
const has = (flag: string) => argv.includes(flag)
const numFlag = (flag: string, def: number) => {
  const i = argv.indexOf(flag)
  if (i === -1 || i === argv.length - 1) return def
  const n = Number(argv[i + 1])
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : def
}

const LIMIT_RAW = numFlag("--limit", 0)
const LIMIT = LIMIT_RAW > 0 ? LIMIT_RAW : Infinity
const CONCURRENCY = numFlag("--concurrency", 6)
const FORCE = has("--force")
const DRY_RUN = has("--dry-run")
const SLUG_FLAG = (() => {
  const i = argv.indexOf("--slug")
  return i !== -1 && argv[i + 1] ? argv[i + 1] : null
})()

const packageRoot = path.resolve(import.meta.dirname, "..")
dotenv.config({ path: path.join(packageRoot, ".env") })
dotenv.config({ path: path.join(packageRoot, "../../apps/diy/.env") })

const CLOUD_NAME = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME
const API_KEY = process.env.CLOUDINARY_API_KEY
const API_SECRET = process.env.CLOUDINARY_API_SECRET
const PUBLIC_PREFIX = "diy/seed"
const UPLOAD_URL = `https://api.cloudinary.com/v1_1/${CLOUD_NAME ?? ""}/image/upload`

const JSON_PATH = path.join(packageRoot, "data", "seed-scraped.json")
const REPORT_PATH = path.join(packageRoot, "data", "mirror-report.md")

if (!DRY_RUN && (!CLOUD_NAME || !API_KEY || !API_SECRET)) {
  throw new Error(
    "[mirror] Cloudinary env missing — need NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET (apps/diy/.env)"
  )
}

const prisma = DRY_RUN ? null : (await import("./index")).prisma

/* ------------------------------------------------------------------ */
/* Rows                                                                */
/* ------------------------------------------------------------------ */

type Image = { url: string; alt: string }

type Row = {
  slug: string
  name: string
  images: Image[]
  imageUrls?: string[]
  imageQuery?: string
  sourceUrl?: string
  imageFallback?: boolean
  [key: string]: unknown
}

function loadRows(): Row[] {
  let raw: unknown
  try {
    raw = JSON.parse(readFileSync(JSON_PATH, "utf8"))
  } catch (err) {
    throw new Error(
      `[mirror] Cannot read data/seed-scraped.json — run \`pnpm exec tsx src/convert-scraped.ts\` first (${(err as Error).message})`
    )
  }
  if (!Array.isArray(raw))
    throw new Error("[mirror] seed-scraped.json: expected a bare array")
  return raw as Row[]
}

function distinctUrls(urls: string[] | undefined): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const u of urls ?? []) {
    try {
      const p = new URL(u)
      const key = p.host + p.pathname
      if (seen.has(key)) continue
      seen.add(key)
      out.push(u)
    } catch {
      /* skip malformed */
    }
  }
  return out
}

function pidFromUrl(url: string): string | null {
  try {
    const u = new URL(url)
    if (u.hostname !== "res.cloudinary.com") return null
    const segs = u.pathname.split("/").filter(Boolean)
    const at = segs.indexOf("upload")
    if (at < 0) return null
    let rest = segs.slice(at + 1)
    const vi = rest.findIndex((s) => /^v\d+$/.test(s))
    if (vi >= 0) rest = rest.slice(vi + 1)
    if (!rest.length) return null
    const joined = decodeURIComponent(rest.join("/"))
    const pid = joined.replace(/\.(jpe?g|png|webp|avif|gif|bmp)$/i, "")
    return pid.startsWith(`${PUBLIC_PREFIX}/`)
      ? pid.slice(PUBLIC_PREFIX.length + 1)
      : pid
  } catch {
    return null
  }
}

function slotOfUrl(url: string, slug: string): number | null {
  const pid = pidFromUrl(url)
  if (!pid) return null
  if (pid === slug) return 0
  if (pid.startsWith(`${slug}_`)) {
    const n = Number(pid.slice(slug.length + 1))
    if (Number.isInteger(n) && n >= 2) return n - 1
  }
  return null
}

function planRow(row: Row): { process: boolean; expected: number } {
  const distinct = distinctUrls(row.imageUrls)
  const expected = Math.max(distinct.length, 1)
  const cloud =
    row.images?.filter((i) => i.url.includes("res.cloudinary.com")).length ?? 0
  if (!FORCE) {
    if (cloud >= expected) return { process: false, expected }
    if (row.imageFallback && cloud >= 1) return { process: false, expected }
  }
  return { process: true, expected }
}

/* ------------------------------------------------------------------ */
/* Wikimedia / Openverse (copied from seed-diy.ts — that file runs     */
/* main() on import, so it cannot be imported here)                    */
/* ------------------------------------------------------------------ */

const COMMONS_API = "https://commons.wikimedia.org/w/api.php"
const OPENVERSE_API = "https://api.openverse.org/v1/images/"
const UA = "TijwaDIYSeedBot/1.0 (https://tijwa.co.ke; contact@tijwa.co.ke)"
const BROWSER_UA =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36"
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
const stripHtml = (s = "") => s.replace(/<[^>]*>/g, "").trim()
const msg = (err: unknown) => (err instanceof Error ? err.message : String(err))

type Credit = {
  slug: string
  query: string
  file: string
  source: string
  author: string
  license: string
}

type SearchHit = {
  fetchUrl: string
  pageUrl: string
  author: string
  license: string
}

async function searchCommons(query: string): Promise<SearchHit | null> {
  const url = new URL(COMMONS_API)
  url.search = new URLSearchParams({
    action: "query",
    format: "json",
    generator: "search",
    gsrnamespace: "6",
    gsrlimit: "20",
    gsrsearch: `${query} filetype:bitmap`,
    prop: "imageinfo",
    iiprop: "url|mime|size|extmetadata",
    iiurlwidth: "800",
  }).toString()

  const res = await fetch(url, { headers: { "User-Agent": UA } })
  if (!res.ok) throw new Error(`Commons API ${res.status}`)
  const json: any = await res.json()
  const pages: any[] = Object.values(json?.query?.pages ?? {})
  pages.sort((a, b) => a.index - b.index)

  const words = query
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length > 2)

  const found = pages
    .map((pg) => ({ pg, info: pg.imageinfo?.[0] }))
    .find(({ pg, info }) => {
      if (info?.mime !== "image/jpeg" || !(info.width >= 600) || !info.thumburl)
        return false
      const licence = info.extmetadata?.LicenseShortName?.value ?? ""
      if (/\b(nc|nd)\b|-nc|-nd/i.test(licence)) return false
      const title = String(pg.title).toLowerCase()
      return words.length === 0 || words.some((w) => title.includes(w))
    })
  if (!found) return null
  const meta = found.info.extmetadata
  return {
    fetchUrl: found.info.thumburl,
    pageUrl: found.info.descriptionurl ?? "",
    author: stripHtml(meta?.Artist?.value),
    license: meta?.LicenseShortName?.value ?? "",
  }
}

async function searchOpenverse(query: string): Promise<SearchHit | null> {
  const url = new URL(OPENVERSE_API)
  url.search = new URLSearchParams({
    q: query,
    page_size: "20",
    license_type: "commercial",
    extension: "jpg",
  }).toString()

  const res = await fetch(url, { headers: { "User-Agent": UA } })
  if (!res.ok) return null
  const json: any = await res.json()
  const words = query
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length > 2)

  const usable = (r: any) =>
    r.url && !(r.width && r.width < 600) && !/-nd\b/i.test(String(r.license ?? ""))
  const matches = (r: any) => {
    const hay = [r.title, ...(r.tags ?? []).map((t: any) => t?.name ?? "")]
      .join(" ")
      .toLowerCase()
    return words.some((w) => hay.includes(w))
  }
  const results: any[] = json?.results ?? []
  const chosen = results.find((r) => usable(r) && matches(r)) ?? results.find(usable)
  if (!chosen) return null
  return {
    fetchUrl: chosen.url,
    pageUrl: chosen.foreign_landing_url ?? chosen.url,
    author: String(chosen.creator ?? "").trim(),
    license: String(chosen.license ?? "").toUpperCase(),
  }
}

/* Fallback searches are rate-limited (Commons 400ms, Openverse 20/min)
   and products share queries — serialize every search behind one chain
   and cache results per query for the whole run. */
let fallbackChain: Promise<unknown> = Promise.resolve()
const queryCache = new Map<string, SearchHit | null>()

function searchSerialized(query: string): Promise<SearchHit | null> {
  const run = async (): Promise<SearchHit | null> => {
    const cached = queryCache.get(query)
    if (cached !== undefined) return cached
    let hit = await searchCommons(query)
    await sleep(400)
    if (!hit) {
      hit = await searchOpenverse(query)
      await sleep(3100)
    }
    queryCache.set(query, hit)
    return hit
  }
  const p = fallbackChain.then(run, run)
  fallbackChain = p.then(
    () => undefined,
    () => undefined
  )
  return p
}

/* ------------------------------------------------------------------ */
/* Download → sharp → signed upload (all in memory)                    */
/* ------------------------------------------------------------------ */

async function download(url: string, referer?: string): Promise<Buffer> {
  let refOrigin: string | undefined
  try {
    refOrigin = referer && /^https?:/.test(referer) ? referer : undefined
  } catch {
    refOrigin = undefined
  }
  let urlOrigin: string | undefined
  try {
    urlOrigin = new URL(url).origin
  } catch {
    urlOrigin = undefined
  }
  const refs: (string | undefined)[] = [refOrigin, urlOrigin, undefined]

  let lastErr: Error = new Error("download failed")
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const headers: Record<string, string> = {
        "User-Agent": BROWSER_UA,
        Accept: "image/avif,image/webp,image/*,*/*;q=0.8",
      }
      const ref = refs[attempt]
      if (ref) headers["Referer"] = ref
      const res = await fetch(url, {
        headers,
        signal: AbortSignal.timeout(30_000),
      })
      if (res.status === 429) {
        lastErr = new Error("HTTP 429")
        await sleep(2000 * (attempt + 1))
        continue
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const buf = Buffer.from(await res.arrayBuffer())
      if (buf.length < 1024)
        throw new Error(`suspicious size ${buf.length}B`)
      return buf
    } catch (err) {
      lastErr = err instanceof Error ? err : new Error(msg(err))
      if (attempt < 2) await sleep(1000 * 2 ** attempt)
    }
  }
  throw lastErr
}

async function normalize(buf: Buffer): Promise<Buffer> {
  const out = await sharp(buf, { failOn: "none" })
    .rotate()
    .resize({ width: 1000, height: 1000, fit: "inside", withoutEnlargement: true })
    .flatten({ background: "#ffffff" })
    .jpeg({ quality: 78 })
    .toBuffer()
  if (out.length < 1024)
    throw new Error(`normalized image too small (${out.length}B)`)
  return out
}

async function upload(jpg: Buffer, barePid: string): Promise<string> {
  const publicId = `${PUBLIC_PREFIX}/${barePid}`
  let lastErr: Error = new Error("upload failed")
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt > 0) await sleep(1500 * attempt)
    try {
      const timestamp = Math.floor(Date.now() / 1000)
      const params: Record<string, string> = {
        overwrite: "true",
        public_id: publicId,
        timestamp: String(timestamp),
      }
      const toSign = Object.keys(params)
        .sort()
        .map((k) => `${k}=${params[k]}`)
        .join("&")
      const signature = createHash("sha1")
        .update(toSign + API_SECRET!)
        .digest("hex")

      const form = new FormData()
      form.append(
        "file",
        new Blob([new Uint8Array(jpg)], { type: "image/jpeg" }),
        `${barePid}.jpg`
      )
      form.append("api_key", API_KEY!)
      form.append("timestamp", String(timestamp))
      form.append("signature", signature)
      form.append("public_id", publicId)
      form.append("overwrite", "true")

      const res = await fetch(UPLOAD_URL, {
        method: "POST",
        body: form,
        signal: AbortSignal.timeout(60_000),
      })
      const json: any = await res.json().catch(() => null)
      if (res.ok && json?.secure_url) {
        if (json.public_id && json.public_id !== publicId) {
          console.warn(
            `[mirror] public_id mismatch: sent ${publicId}, got ${json.public_id}`
          )
        }
        return json.secure_url as string
      }
      const reason = json?.error?.message ?? `HTTP ${res.status}`
      lastErr = new Error(String(reason))
      if (res.status === 429 || res.status === 420 || res.status >= 500)
        continue
      throw lastErr
    } catch (err) {
      lastErr = new Error(msg(err))
    }
  }
  throw lastErr
}

/* ------------------------------------------------------------------ */
/* Stats / report                                                      */
/* ------------------------------------------------------------------ */

type RowStatus = "ok" | "partial" | "fallback" | "failed"

const stats = {
  processed: 0,
  ok: 0,
  partial: 0,
  fallback: 0,
  failed: 0,
  vendorOk: 0,
  fallbackOk: 0,
  failureTotal: 0,
}
const hostStats = new Map<string, { attempted: number; ok: number; failed: number }>()
const failures: { slug: string; url: string; reason: string }[] = []
const MAX_FAILURES = 500
const credits: Credit[] = []
const placeholderSlugs: string[] = []

function noteHost(url: string, ok: boolean) {
  let host: string
  try {
    host = new URL(url).host
  } catch {
    host = "(invalid)"
  }
  const h = hostStats.get(host) ?? { attempted: 0, ok: 0, failed: 0 }
  h.attempted++
  if (ok) h.ok++
  else h.failed++
  hostStats.set(host, h)
}

function noteFailure(slug: string, url: string, reason: string) {
  stats.failureTotal++
  if (failures.length < MAX_FAILURES) failures.push({ slug, url, reason })
}

function fmtElapsed(ms: number): string {
  const s = Math.round(ms / 1000)
  const m = Math.floor(s / 60)
  return m > 0 ? `${m}m ${s % 60}s` : `${s}s`
}

function logProgress(total: number, startedAt: number) {
  const uploads = stats.vendorOk + stats.fallbackOk
  console.log(
    `[mirror] ${stats.processed}/${total} ok=${stats.ok} partial=${stats.partial} fallback=${stats.fallback} failed=${stats.failed} uploads=${uploads} failures=${stats.failureTotal} elapsed=${fmtElapsed(Date.now() - startedAt)}`
  )
}

function esc(cell: string): string {
  return cell.replace(/\|/g, "\\|")
}

function buildReport(input: {
  totalRows: number
  skipped: number
  processed: number
  elapsedMs: number
}): string {
  const lines: string[] = []
  lines.push("# Mirror report — scraped images → Cloudinary")
  lines.push("")
  lines.push(`- Generated: ${new Date().toISOString()}`)
  lines.push(
    `- Cloud: ${CLOUD_NAME} · prefix \`${PUBLIC_PREFIX}/\` · concurrency ${CONCURRENCY}${
      FORCE ? " · force" : ""
    }${LIMIT !== Infinity ? ` · limit ${LIMIT}` : ""}`
  )
  lines.push(
    `- Rows: ${input.totalRows} · skipped ${input.skipped} · processed ${input.processed} · elapsed ${fmtElapsed(input.elapsedMs)}`
  )
  lines.push(
    `- Status: ok ${stats.ok} · partial ${stats.partial} · fallback ${stats.fallback} · failed ${stats.failed} · placeholders ${placeholderSlugs.length}`
  )
  lines.push(
    `- Uploads: vendor ${stats.vendorOk} · wikimedia/openverse ${stats.fallbackOk} · failures ${stats.failureTotal}`
  )
  lines.push("")

  lines.push("## Per-host")
  lines.push("")
  lines.push("| host | attempted | ok | failed |")
  lines.push("| --- | ---: | ---: | ---: |")
  const hosts = [...hostStats.entries()].sort((a, b) => b[1].attempted - a[1].attempted)
  if (!hosts.length) lines.push("| — | 0 | 0 | 0 |")
  for (const [host, h] of hosts)
    lines.push(`| ${esc(host)} | ${h.attempted} | ${h.ok} | ${h.failed} |`)
  lines.push("")

  lines.push(`## Failures (${stats.failureTotal}${failures.length < stats.failureTotal ? `, showing ${failures.length}` : ""})`)
  lines.push("")
  if (!failures.length) {
    lines.push("None.")
  } else {
    lines.push("| slug | url | reason |")
    lines.push("| --- | --- | --- |")
    for (const f of failures)
      lines.push(`| ${esc(f.slug)} | ${esc(f.url)} | ${esc(f.reason)} |`)
    if (failures.length < stats.failureTotal)
      lines.push(`| … | … | ${stats.failureTotal - failures.length} more |`)
  }
  lines.push("")

  lines.push(`## Wikimedia/Openverse credits (${credits.length})`)
  lines.push("")
  if (!credits.length) {
    lines.push("None.")
  } else {
    for (const c of credits)
      lines.push(
        `- \`${c.slug}\` — "${esc(c.query)}" — ${esc(c.author) || "?"} — ${esc(c.license)} — ${esc(c.source)}`
      )
  }
  lines.push("")

  lines.push(`## Placeholders — no working image (${placeholderSlugs.length})`)
  lines.push("")
  if (!placeholderSlugs.length) {
    lines.push("None.")
  } else {
    for (const s of placeholderSlugs) lines.push(`- \`${s}\``)
  }
  lines.push("")

  return lines.join("\n")
}

/* ------------------------------------------------------------------ */
/* Flush (JSON atomic rewrite + batched raw SQL)                       */
/* ------------------------------------------------------------------ */

let rows: Row[] = []
let jsonDirty = false
const pendingDb = new Set<number>()
let flushChain: Promise<void> = Promise.resolve()

async function writeJson() {
  const tmp = `${JSON_PATH}.tmp`
  await fs.writeFile(tmp, `${JSON.stringify(rows)}\n`)
  await fs.rename(tmp, JSON_PATH)
}

async function flushDb() {
  const indices = [...pendingDb]
  pendingDb.clear()
  if (!indices.length || !prisma) return
  const BATCH = 250
  for (let i = 0; i < indices.length; i += BATCH) {
    const batch = indices.slice(i, i + BATCH).map((idx) => rows[idx])
    const values = Prisma.join(
      batch.map((r) =>
        Prisma.sql`(${r.slug}, ${JSON.stringify(r.images)}::jsonb)`
      )
    )
    await prisma.$executeRaw`
      UPDATE diy_products AS p
      SET images = v.images, updated_at = NOW()
      FROM (VALUES ${values}) AS v(slug, images)
      WHERE p.slug = v.slug
    `
  }
}

async function doFlush() {
  if (DRY_RUN) return
  const wantJson = jsonDirty
  const wantDb = pendingDb.size > 0
  if (!wantJson && !wantDb) return
  jsonDirty = false
  if (wantJson) await writeJson()
  if (wantDb) await flushDb()
}

function scheduleFlush() {
  flushChain = flushChain.then(doFlush).catch((err) => {
    console.error("[mirror] flush failed:", err)
  })
}

/* ------------------------------------------------------------------ */
/* Per-row processing                                                  */
/* ------------------------------------------------------------------ */

async function processRow(row: Row): Promise<RowStatus> {
  const distinct = distinctUrls(row.imageUrls)
  const expected = Math.max(distinct.length, 1)
  const slug = row.slug
  const alt = row.name || slug
  const imagesBefore = JSON.stringify(row.images ?? [])
  const hadFallback = row.imageFallback === true
  const slots: (string | null)[] = new Array(expected).fill(null)

  for (const img of row.images ?? []) {
    if (!img.url.includes("res.cloudinary.com")) continue
    const slot = slotOfUrl(img.url, slug)
    if (slot !== null && slot >= 0 && slot < expected && !slots[slot])
      slots[slot] = img.url
  }

  if (FORCE && distinct.length === 0) slots.fill(null)

  const skipVendor = hadFallback && !FORCE
  let vendorOkThisRun = 0

  if (!skipVendor) {
    for (let i = 0; i < distinct.length; i++) {
      if (slots[i] && !FORCE) continue
      const url = distinct[i]
      const bare = i === 0 ? slug : `${slug}_${i + 1}`
      try {
        const jpg = await normalize(await download(url, row.sourceUrl))
        const uploaded = await upload(jpg, bare)
        slots[i] = uploaded
        vendorOkThisRun++
        stats.vendorOk++
        noteHost(url, true)
      } catch (err) {
        noteFailure(slug, url, msg(err))
        noteHost(url, false)
      }
    }
  }

  if (vendorOkThisRun > 0 && row.imageFallback) {
    delete row.imageFallback
    jsonDirty = true
  }

  let usedFallback = false
  const got = () => slots.filter(Boolean).length

  if (got() === 0) {
    const query = row.imageQuery || row.name || slug
    try {
      const hit = await searchSerialized(query)
      if (hit) {
        const jpg = await normalize(await download(hit.fetchUrl, hit.pageUrl))
        const uploaded = await upload(jpg, slug)
        slots[0] = uploaded
        usedFallback = true
        stats.fallbackOk++
        row.imageFallback = true
        jsonDirty = true
        credits.push({
          slug,
          query,
          file: `${slug}.jpg`,
          source: hit.pageUrl,
          author: hit.author,
          license: hit.license,
        })
      } else {
        noteFailure(slug, `(query: ${query})`, "no Wikimedia/Openverse hit")
      }
    } catch (err) {
      noteFailure(slug, `(query: ${query})`, msg(err))
    }
  }

  const next: Image[] = slots
    .filter((u): u is string => !!u)
    .map((url) => ({ url, alt }))
  if (next.length === 0) {
    next.push({ url: `/seed/${slug}.jpg`, alt })
    placeholderSlugs.push(slug)
  }
  row.images = next

  const imagesAfter = JSON.stringify(next)
  if (imagesAfter !== imagesBefore) {
    jsonDirty = true
    pendingDb.add(rows.indexOf(row))
  }

  const filled = next.filter((i) => i.url.includes("res.cloudinary.com")).length
  if (usedFallback) {
    stats.fallback++
    return "fallback"
  }
  if (filled >= expected) {
    stats.ok++
    return "ok"
  }
  if (filled > 0) {
    stats.partial++
    return "partial"
  }
  stats.failed++
  return "failed"
}

async function runWorkers(
  work: { row: Row }[],
  concurrency: number,
  startedAt: number
) {
  let cursor = 0
  const worker = async () => {
    while (true) {
      const i = cursor++
      if (i >= work.length) return
      const row = work[i].row
      try {
        await processRow(row)
      } catch (err) {
        stats.failed++
        noteFailure(row.slug, "", `unexpected: ${msg(err)}`)
      }
      stats.processed++
      if (stats.processed % 50 === 0) logProgress(work.length, startedAt)
      if (stats.processed % 100 === 0) scheduleFlush()
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(concurrency, work.length) }, () => worker())
  )
}

/* ------------------------------------------------------------------ */

async function main() {
  const startedAt = Date.now()
  rows = loadRows()

  console.log(
    `[mirror] rows=${rows.length} limit=${LIMIT === Infinity ? "all" : LIMIT} concurrency=${CONCURRENCY} force=${FORCE} dry-run=${DRY_RUN}`
  )

  const work: { row: Row }[] = []
  let skipped = 0
  for (const row of rows) {
    if (SLUG_FLAG && row.slug !== SLUG_FLAG) continue
    const plan = planRow(row)
    if (!plan.process) {
      skipped++
      continue
    }
    if (work.length < LIMIT) work.push({ row })
  }
  console.log(`[mirror] skip=${skipped} work=${work.length}`)

  if (DRY_RUN) {
    let imgTotal = 0
    const hostPending = new Map<string, number>()
    for (const w of work) {
      const d = distinctUrls(w.row.imageUrls)
      imgTotal += Math.max(d.length, 1)
      for (const u of d) {
        try {
          const host = new URL(u).host
          hostPending.set(host, (hostPending.get(host) ?? 0) + 1)
        } catch {
          /* skip */
        }
      }
    }
    console.log(
      `[mirror] dry-run: would attempt ≈${imgTotal} uploads across ${work.length} rows`
    )
    const hosts = [...hostPending.entries()].sort((a, b) => b[1] - a[1])
    for (const [host, n] of hosts) console.log(`  ${host}: ${n}`)
    return
  }

  if (!prisma) throw new Error("[mirror] database unavailable")
  if (!process.env.DATABASE_URL)
    throw new Error(
      "[mirror] DATABASE_URL is not set. Add it to apps/diy/.env before mirroring."
    )

  await runWorkers(work, CONCURRENCY, startedAt)
  logProgress(work.length, startedAt)

  scheduleFlush()
  await flushChain
  await doFlush()

  const elapsedMs = Date.now() - startedAt
  const report = buildReport({
    totalRows: rows.length,
    skipped,
    processed: stats.processed,
    elapsedMs,
  })
  await fs.writeFile(REPORT_PATH, report)

  console.log("\n[mirror] complete")
  console.log(
    `  ok=${stats.ok} partial=${stats.partial} fallback=${stats.fallback} failed=${stats.failed} placeholders=${placeholderSlugs.length}`
  )
  console.log(
    `  uploads: vendor=${stats.vendorOk} wikimedia/openverse=${stats.fallbackOk} failures=${stats.failureTotal}`
  )
  console.log(`  elapsed: ${fmtElapsed(elapsedMs)}`)
  console.log(`  report: data/mirror-report.md`)
}

main()
  .then(async () => {
    if (prisma) await prisma.$disconnect()
  })
  .catch(async (error) => {
    console.error("\n[mirror] failed:", error)
    if (prisma) await prisma.$disconnect()
    process.exit(1)
  })
