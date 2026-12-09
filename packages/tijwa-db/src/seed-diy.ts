import { readFileSync } from "node:fs"
import fs from "node:fs/promises"
import path from "node:path"
import { randomUUID } from "node:crypto"
import dotenv from "dotenv"

import { Prisma } from "../generated/prisma/client"
import {
  diyCategories,
  diyImageQueries,
  diyProducts,
  diyProjects,
  type DiySeedProduct,
} from "./seed-diy-data"

/**
 * Usage:
 *   seed-diy.ts --validate        check data only (no DB, no network)
 *   seed-diy.ts --images-only     fetch missing product photos from Wikimedia Commons
 *   seed-diy.ts --images          fetch images, then seed
 *   seed-diy.ts                   seed categories + products only (bulk SQL)
 *   seed-diy.ts --projects        also seed projects (off by default)
 *   seed-diy.ts --prune           also deactivate DB rows no longer in the seed
 *   seed-diy.ts --images --force  re-download images that already exist
 */
const args = new Set(process.argv.slice(2))
const VALIDATE_ONLY = args.has("--validate")
const IMAGES_ONLY = args.has("--images-only")
const FETCH_IMAGES = args.has("--images") || IMAGES_ONLY
const PRUNE = args.has("--prune")
const FORCE = args.has("--force")
const SEED_PROJECTS = args.has("--projects")

const packageRoot = path.resolve(import.meta.dirname, "..")
dotenv.config({ path: path.join(packageRoot, ".env") })
dotenv.config({ path: path.join(packageRoot, "../../apps/diy/.env") })

// Same DB connection path as src/seed.ts: packages/tijwa-db/.env first
// (wins), app .env as fallback — both apps resolve to one DATABASE_URL.
const { prisma } = await import("./index")

const IMAGE_DIR = path.join(packageRoot, "../../apps/diy/public/seed")

/* ------------------------------------------------------------------ */
/* Scraped catalog (data/seed-scraped.json from convert-scraped.ts)    */
/* ------------------------------------------------------------------ */

type ScrapedRow = DiySeedProduct & {
  source: string
  sourceId: string
  sourceUrl: string
  sourcePriceCents: number
  sourceCategoryPath: string[]
  imageUrls: string[]
  imageQuery: string
  availability: string
  stockQty: number
  categoryMethod: string
}

function loadScraped(): ScrapedRow[] {
  const file = path.join(packageRoot, "data", "seed-scraped.json")
  let raw: unknown
  try {
    raw = JSON.parse(readFileSync(file, "utf8"))
  } catch (err) {
    throw new Error(
      `[tijwa-db] Cannot read data/seed-scraped.json — run \`pnpm exec tsx src/convert-scraped.ts\` first (${(err as Error).message})`
    )
  }
  const rows = Array.isArray(raw)
    ? raw
    : (raw as { products?: ScrapedRow[] }).products
  if (!Array.isArray(rows))
    throw new Error(
      "[tijwa-db] seed-scraped.json: expected an array or { products: [...] }"
    )
  return rows
}

const scrapedProducts = loadScraped()
const curatedSlugs = new Set(diyProducts.map((p) => p.slug))
/** Curated always wins on slug collision (same rule the converter applies). */
const scrapedKept = scrapedProducts.filter((p) => !curatedSlugs.has(p.slug))
const scrapedSkipped = scrapedProducts.length - scrapedKept.length

for (const p of scrapedKept) {
  if (!diyImageQueries[p.slug]) diyImageQueries[p.slug] = p.imageQuery
}

const allProducts: DiySeedProduct[] = [...diyProducts, ...scrapedKept]

/* ------------------------------------------------------------------ */
/* Price rule (R1, D7, D4) — applied once, at write time               */
/* ------------------------------------------------------------------ */

const PRICE_RULE = { thresholdCents: 50_000, above: 1.3, atOrBelow: 1.5 }

function applyPriceRule(cents: number): number {
  if (cents <= 0) return 0
  const mult =
    cents > PRICE_RULE.thresholdCents ? PRICE_RULE.above : PRICE_RULE.atOrBelow
  return Math.round(cents * mult) // integer cents only — no whole-KSh forcing (D4)
}

/* ------------------------------------------------------------------ */
/* Validation                                                          */
/* ------------------------------------------------------------------ */

function validateSeed() {
  const errors: string[] = []
  const categorySlugs = new Set<string>()
  const productSlugs = new Set<string>()
  const projectSlugs = new Set<string>()

  for (const c of diyCategories) {
    if (categorySlugs.has(c.slug))
      errors.push(`Duplicate category slug: ${c.slug}`)
    categorySlugs.add(c.slug)
  }

  for (const p of allProducts) {
    if (productSlugs.has(p.slug))
      errors.push(`Duplicate product slug: ${p.slug}`)
    productSlugs.add(p.slug)
    if (!categorySlugs.has(p.categorySlug))
      errors.push(`Product ${p.slug}: unknown category "${p.categorySlug}"`)
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.slug))
      errors.push(`Product ${p.slug}: slug must be lowercase kebab-case`)
    if (!(typeof p.price === "number" && Number.isFinite(p.price) && p.price >= 0))
      errors.push(`Product ${p.slug}: bad price "${p.price}"`)
    if (!p.name || !p.shortDesc || !p.description)
      errors.push(`Product ${p.slug}: missing name or description`)
    if (p.specifications.length === 0)
      errors.push(`Product ${p.slug}: no specifications`)
    const pack = p.unit.match(/^Pack of (\d+)$/)
    if (pack) {
      const size = p.specifications.find((s) => s.label === "Pack size")
      if (size?.pieces !== Number(pack[1]))
        errors.push(
          `Product ${p.slug}: pack size spec does not match unit "${p.unit}"`
        )
      if (!p.name.includes(`(Pack of ${pack[1]})`))
        errors.push(
          `Product ${p.slug}: name should include "(Pack of ${pack[1]})"`
        )
    }
    if (!diyImageQueries[p.slug])
      errors.push(`Product ${p.slug}: no image query registered`)
  }

  for (const proj of diyProjects) {
    if (projectSlugs.has(proj.slug))
      errors.push(`Duplicate project slug: ${proj.slug}`)
    projectSlugs.add(proj.slug)
    if (proj.products.length === 0)
      errors.push(`Project ${proj.slug}: has no products`)
    if (!proj.products.some((l) => l.isRequired))
      errors.push(`Project ${proj.slug}: needs at least one required product`)
    if (proj.steps.length < 3)
      errors.push(`Project ${proj.slug}: needs at least 3 steps`)
    const seen = new Set<string>()
    for (const l of proj.products) {
      if (!productSlugs.has(l.productSlug))
        errors.push(`Project ${proj.slug}: unknown product "${l.productSlug}"`)
      if (seen.has(l.productSlug))
        errors.push(`Project ${proj.slug}: duplicate link "${l.productSlug}"`)
      seen.add(l.productSlug)
    }
  }

  if (errors.length) {
    console.error(`\nSeed validation failed (${errors.length}):`)
    errors.forEach((e) => console.error("  - " + e))
    process.exit(1)
  }

  const perCategory = new Map<string, number>()
  for (const p of allProducts)
    perCategory.set(p.categorySlug, (perCategory.get(p.categorySlug) ?? 0) + 1)
  const packs = allProducts.filter((p) => p.unit.startsWith("Pack of")).length

  console.log("Seed validation passed")
  console.log(`  categories: ${diyCategories.length}`)
  console.log(
    `  products:   ${allProducts.length} (${diyProducts.length} curated + ${scrapedKept.length} scraped; ${packs} sold as packs)`
  )
  if (scrapedSkipped)
    console.log(
      `  note:       ${scrapedSkipped} scraped row(s) skipped — slug already in curated seed (curated wins)`
    )
  console.log(`  projects:   ${diyProjects.length}`)
  for (const c of diyCategories)
    console.log(`    ${c.slug.padEnd(26)} ${perCategory.get(c.slug) ?? 0}`)
}

/* ------------------------------------------------------------------ */
/* Image fetching (Wikimedia Commons, freely licensed)                  */
/* ------------------------------------------------------------------ */

const COMMONS_API = "https://commons.wikimedia.org/w/api.php"
const OPENVERSE_API = "https://api.openverse.org/v1/images/"
const UA = "TijwaDIYSeedBot/1.0 (https://tijwa.co.ke; contact@tijwa.co.ke)"
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
const stripHtml = (s = "") => s.replace(/<[^>]*>/g, "").trim()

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
      if (/\b(nc|nd)\b|-nc|-nd/i.test(licence)) return false // keep commercial-safe only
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

/* Openverse fallback: aggregates Flickr, museums and other CC sources.
   Anonymous limits: 20/min, 200/day — callers must sleep between calls. */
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

/* Niche part numbers (e.g. "CD4017") have no stock photo on either source.
   Reuse a close family photo so every product card has a working image;
   credits.json records the reuse. Remove an entry once a real photo is added. */
const IMAGE_FALLBACKS: Record<string, string> = {
  "mosfet-irlz44n-pack-5": "mosfet-irfz44n-pack-5",
  "mosfet-irf540n-pack-5": "mosfet-irf3205-pack-3",
  "cd4017-counter-pack-3": "cd4011-quad-nand-pack-5",
  "pc817-optocoupler-pack-10": "4n25-optocoupler-pack-10",
  "transistor-tip32c-pack-5": "transistor-tip31c-pack-5",
  "transistor-tip125-pack-5": "tip120-darlington-pack-5",
  "transistor-2sd880-pack-5": "transistor-bd139-pack-5",
  "transistor-2n7000-pack-10": "transistor-2n2222a-pack-10",
  "lm2576-5v-regulator-pack-3": "lm2596-buck-converter",
  "tlc555-timer-pack-5": "ne555-timer-pack-5",
  "74hc08-quad-and-pack-5": "74hc00-quad-nand-pack-5",
  "74hc32-quad-or-pack-5": "74hc02-quad-nor-pack-5",
  "74hc132-quad-nand-schmitt-pack-5": "74hc14-schmitt-pack-3",
  "74hc138-decoder-pack-3": "74hc245-bus-transceiver-pack-3",
  "74hc4511-bcd-driver-pack-3": "74hc574-octal-latch-pack-3",
  "cd4026-counter-pack-5": "cd4011-quad-nand-pack-5",
  "cd4060-oscillator-pack-5": "cd4011-quad-nand-pack-5",
  "moc3021-optocoupler-pack-5": "4n25-optocoupler-pack-10",
  "usb-c-breakout-pack-3": "usb-micro-breakout-pack-3",
  "jsn-sr04t-waterproof-ultrasonic": "hc-sr04-ultrasonic-sensor-2",
  "vl53l0x-tof-sensor": "vl53l1x-tof-sensor",
  "mq2-gas-sensor-module": "mq3-alcohol-sensor",
  "mq135-air-quality-sensor": "mq3-alcohol-sensor",
  "mq7-co-sensor": "mq3-alcohol-sensor",
  "flame-sensor-module": "ir-obstacle-sensor-fc51",
  "tcrt5000-line-tracker-module": "line-tracking-array-4ch",
  "max30102-pulse-oximeter": "pulse-sensor-analog",
  "esp32-devkit-v1": "esp32-s3-devkitc-1",
  "relay-module-2-channel": "relay-module-4-channel",
  "tm1637-4-digit-display": "tm1650-4digit-module",
  "microsd-card-module": "esp32-cam-module",
  "joystick-module-2-axis": "joystick-shield-uno",
  "ads1115-adc-module": "mcp4725-dac",
  "dfplayer-mini-mp3": "lm386-audio-amp-pack-3",
  "pam8403-amp-pack-2": "lm386-audio-amp-pack-3",
  "mcp23017-expander": "shift-register-74hc595-module",
  "tca9548a-i2c-mux": "oled-096-i2c-module",
  "max485-rs485": "mcp2515-can",
  "ac-dimmer-triac-module": "relay-srd-05vdc-pack-5",
  "hc-06-bluetooth-module": "hc-05-bluetooth-module",
  "sim800l-gsm-module": "hc-05-bluetooth-module",
  "hc-12-serial-radio": "hc-05-bluetooth-module",
  "rf-relay-module-433": "rf-433mhz-pair",
  "rf-encoder-pt2262-kit": "rf-remote-4button-433",
  "wireless-door-sensor-433": "wireless-pir-tx-433",
  "dupont-crimp-pins-pack-100": "dupont-crimp-connector-kit-620",
  "lever-connector-kit-30": "screw-terminal-2p-pack-10",
  "usb-power-tester": "usb-micro-cable-1m",
  "u-nuts-m3-pack-10": "washer-m3-pack-100",
  "pan-tilt-bracket-sg90": "sg90-micro-servo",
}

async function fetchImages() {
  await fs.mkdir(IMAGE_DIR, { recursive: true })
  const creditsPath = path.join(IMAGE_DIR, "credits.json")
  let credits: Credit[] = await fs
    .readFile(creditsPath, "utf8")
    .then(JSON.parse)
    .catch(() => [])

  const byQuery = new Map<
    string,
    { bytes: Buffer; source: string; author: string; license: string }
  >()
  const missing: string[] = []
  let saved = 0

  for (const product of allProducts) {
    // Already mirrored to Cloudinary (D2) — the Wikimedia/Openverse
    // fetcher must never overwrite it.
    if (product.images[0]?.url?.startsWith("http")) continue

    const file = `${product.slug}.jpg`
    const dest = path.join(IMAGE_DIR, file)
    if (!FORCE && (await fs.stat(dest).catch(() => null))) continue

    const query = diyImageQueries[product.slug]

    // Sample images only: for known niche part numbers skip the network
    // entirely and reuse a close family photo so the card is never broken.
    const fallbackSlug = IMAGE_FALLBACKS[product.slug]
    if (fallbackSlug) {
      const src = path.join(IMAGE_DIR, `${fallbackSlug}.jpg`)
      if (await fs.stat(src).catch(() => null)) {
        await fs.copyFile(src, dest)
        const origin = credits.find((c) => c.slug === fallbackSlug)
        credits = credits.filter((c) => c.slug !== product.slug)
        credits.push({
          slug: product.slug,
          query,
          file,
          source: origin?.source
            ? `${origin.source} (reused from ${fallbackSlug})`
            : `reused from ${fallbackSlug}.jpg`,
          author: origin?.author ?? "",
          license: origin?.license ?? "",
        })
        saved++
        continue
      }
    }

    let failure: string | null = null
    try {
      let hit = byQuery.get(query)
      if (!hit) {
        let found = await searchCommons(query)
        await sleep(400)
        if (!found) {
          found = await searchOpenverse(query)
          await sleep(3100) // Openverse anon limit: 20/min
        }
        if (!found) {
          failure = `query: "${query}"`
        } else {
          const imgRes = await fetch(found.fetchUrl, {
            headers: { "User-Agent": UA },
          }).then(async (r) =>
            // Flickr CDN rejects bot UAs with 403; retry with a browser UA
            r.status === 403
              ? fetch(found.fetchUrl, {
                  headers: {
                    "User-Agent":
                      "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36",
                  },
                })
              : r
          )
          if (!imgRes.ok) throw new Error(`download ${imgRes.status}`)
          hit = {
            bytes: Buffer.from(await imgRes.arrayBuffer()),
            source: found.pageUrl,
            author: found.author,
            license: found.license,
          }
          byQuery.set(query, hit)
          await sleep(400)
        }
      }

      if (hit) {
        await fs.writeFile(dest, hit.bytes)
        credits = credits.filter((c) => c.slug !== product.slug)
        credits.push({
          slug: product.slug,
          query,
          file,
          source: hit.source,
          author: hit.author,
          license: hit.license,
        })
        saved++
        continue
      }
    } catch (err) {
      failure = `error: ${(err as Error).message}`
    }

    missing.push(`${product.slug}  (${failure ?? "no image source"})`)
  }

  await fs.writeFile(creditsPath, JSON.stringify(credits, null, 2))
  console.log(`\nImages: ${saved} saved to ${IMAGE_DIR}`)
  if (missing.length) {
    console.log(
      `${missing.length} need a manual photo (save as <slug>.jpg in that folder):`
    )
    missing.forEach((m) => console.log("  - " + m))
  }
  console.log(
    "Review every image before launch and show credits (credits.json) where a licence requires it."
  )
}

/* ------------------------------------------------------------------ */
/* Database seeding                                                    */
/* ------------------------------------------------------------------ */

async function seedDatabase() {
  console.log("\nSeeding DIY demo catalog (dev-only content) ...")

  const categoryIds = new Map<string, string>()
  for (const category of diyCategories) {
    const record = await prisma.diyCategory.upsert({
      where: { slug: category.slug },
      update: {
        name: category.name,
        description: category.description,
        sortOrder: category.sortOrder,
        isActive: true,
      },
      create: {
        name: category.name,
        slug: category.slug,
        description: category.description,
        sortOrder: category.sortOrder,
      },
    })
    categoryIds.set(category.slug, record.id)
  }

  // Bulk upsert: one round-trip per batch instead of one per product.
  // Per-row upserts against the remote DB took hours; this runs in minutes.
  const BATCH = 250
  const rows = allProducts.map((product) => ({
    id: randomUUID(),
    categoryId: categoryIds.get(product.categorySlug)!,
    name: product.name,
    slug: product.slug,
    shortDesc: product.shortDesc,
    description: product.description,
    unit: product.unit,
    specifications: product.specifications,
    // R1/D7: rule executes once, here; data files stay raw pre-rule.
    priceCents: applyPriceRule(Math.round(product.price * 100)),
    images: product.images,
    isFeatured: product.isFeatured,
    sortOrder: product.sortOrder,
    seoTitle: product.seoTitle,
    seoDesc: product.seoDesc,
    stockQty: 10, // D3: operator rule — every product, create and update
  }))
  const jsonb = (value: unknown) =>
    value == null
      ? Prisma.sql`NULL`
      : Prisma.sql`${JSON.stringify(value)}::jsonb`

  for (let i = 0; i < rows.length; i += BATCH) {
    const batch = rows.slice(i, i + BATCH)
    const values = Prisma.join(
      batch.map(
        (r) =>
          Prisma.sql`(${r.id}, ${r.categoryId}, ${r.name}, ${r.slug}, ${r.shortDesc}, ${r.description}, ${r.unit}, ${jsonb(r.specifications)}, ${r.priceCents}, ${jsonb(r.images)}, ${true}, ${r.isFeatured}, ${r.sortOrder}, ${r.seoTitle}, ${r.seoDesc}, ${r.stockQty}, NOW())`
      )
    )
    await prisma.$executeRaw`
      INSERT INTO diy_products (
        id, category_id, name, slug, short_desc, description, unit,
        specifications, price_cents, images, is_active, is_featured,
        sort_order, seo_title, seo_desc, stock_qty, updated_at
      ) VALUES ${values}
      ON CONFLICT (slug) DO UPDATE SET
        category_id = EXCLUDED.category_id,
        name = EXCLUDED.name,
        short_desc = EXCLUDED.short_desc,
        description = EXCLUDED.description,
        unit = EXCLUDED.unit,
        specifications = EXCLUDED.specifications,
        price_cents = EXCLUDED.price_cents,
        images = EXCLUDED.images,
        is_active = EXCLUDED.is_active,
        is_featured = EXCLUDED.is_featured,
        sort_order = EXCLUDED.sort_order,
        seo_title = EXCLUDED.seo_title,
        seo_desc = EXCLUDED.seo_desc,
        stock_qty = EXCLUDED.stock_qty,
        updated_at = NOW()
    `
    console.log(
      `  products: ${Math.min(i + BATCH, rows.length)}/${rows.length}`
    )
  }

  if (SEED_PROJECTS) {
    for (const project of diyProjects) {
      const linkCreates = project.products.map((link) => ({
        product: { connect: { slug: link.productSlug } },
        quantity: link.quantity,
        isRequired: link.isRequired,
      }))
      const data = {
        title: project.title,
        category: project.category,
        shortDesc: project.shortDesc,
        description: project.description,
        steps: project.steps,
        images: project.images,
        isFeatured: project.isFeatured,
        sortOrder: project.sortOrder,
        seoTitle: project.seoTitle,
        seoDesc: project.seoDesc,
        isActive: true,
      }
      await prisma.diyProject.upsert({
        where: { slug: project.slug },
        update: { ...data, products: { deleteMany: {}, create: linkCreates } },
        create: {
          slug: project.slug,
          ...data,
          products: { create: linkCreates },
        },
      })
    }
  } else {
    console.log("  projects:    skipped (run with --projects to seed them)")
  }

  if (PRUNE) {
    const [c, p] = await Promise.all([
      prisma.diyCategory.updateMany({
        where: { slug: { notIn: diyCategories.map((x) => x.slug) } },
        data: { isActive: false },
      }),
      prisma.diyProduct.updateMany({
        where: { slug: { notIn: allProducts.map((x) => x.slug) } },
        data: { isActive: false },
      }),
    ])
    let j = 0
    if (SEED_PROJECTS) {
      const r = await prisma.diyProject.updateMany({
        where: { slug: { notIn: diyProjects.map((x) => x.slug) } },
        data: { isActive: false },
      })
      j = r.count
    }
    console.log(
      `Pruned (deactivated): ${c.count} categories, ${p.count} products${
        SEED_PROJECTS ? `, ${j} projects` : ""
      }`
    )
  }

  const [categoryCount, productCount] = await Promise.all([
    prisma.diyCategory.count(),
    prisma.diyProduct.count(),
  ])

  console.log("\nSeed complete")
  console.log(
    `  categories:    ${categoryCount} (${diyCategories.length} in seed)`
  )
  console.log(
    `  products:      ${productCount} (${allProducts.length} in seed: ${diyProducts.length} curated + ${scrapedKept.length} scraped)`
  )
  if (SEED_PROJECTS) {
    const [projectCount, linkCount] = await Promise.all([
      prisma.diyProject.count(),
      prisma.diyProjectProduct.count(),
    ])
    console.log(
      `  projects:      ${projectCount} (${diyProjects.length} in seed)`
    )
    console.log(`  project links: ${linkCount}`)
  } else {
    console.log("  projects:      not seeded this run (pass --projects)")
  }
  console.log(
    "\nNOTE: prices/specs in this seed are demo content - replace before production."
  )
}

/* ------------------------------------------------------------------ */

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error(
      "[tijwa-db] DATABASE_URL is not set. Add it to apps/diy/.env before seeding."
    )
  }

  validateSeed()
  if (VALIDATE_ONLY) return
  if (FETCH_IMAGES) await fetchImages()
  if (IMAGES_ONLY) return
  await seedDatabase()
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error("\nSeed failed:", error)
    await prisma.$disconnect()
    process.exit(1)
  })
