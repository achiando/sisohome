import { prisma } from "./db"
import type { ProductWithCategory } from "./products"

/**
 * In-memory scored product search.
 *
 * The DIY catalog is ~835 active products, so the whole active set is
 * cached in process memory (60s TTL, invalidated on admin save) and
 * scored in JS. That gives us spec-aware matching, unit normalization
 * and synonyms without new database infrastructure.
 *
 * Matching is read-only over public catalog data — same exposure as
 * the existing /api/assistant route.
 */

/* ------------------------------------------------------------------ *
 * Query normalization
 * ------------------------------------------------------------------ */

/**
 * Units that may glue to a number ("50v", "10k", "0.47uf") or appear
 * as their own word after splitting ("50 v" → 50 + v). Electronics
 * shorthands (n = nF, u = µF, p = pF, r = Ω) are included.
 */
const KNOWN_UNITS = new Set([
  "v", "mv", "uv", "kv", "volt", "volts",
  "uf", "µf", "nf", "pf", "f", "farad", "farads",
  "ohm", "ohms", "ω", "k", "kohm", "kohms", "kω", "r",
  "a", "ma", "ua", "ka", "amp", "amps", "ampere",
  "w", "mw", "kw", "watt", "watts",
  "hz", "khz", "mhz", "ghz",
  "s", "ms", "sec", "secs", "second", "seconds",
  "min", "mins", "h", "hr", "hrs", "hour", "hours",
  "mm", "cm", "m", "in", "inch", "inches",
  "g", "kg", "ml", "l", "pct", "%",
  "n", "p", "u",
])

/** Unit aliases applied to number+unit tokens ("10k" → 10 kohm / 10 kΩ). */
const UNIT_ALIASES: Record<string, string[]> = {
  v: ["volt", "volts"],
  mv: ["millivolt", "millivolts"],
  uf: ["µf", "microfarad", "microfarads"],
  "µf": ["uf", "microfarad", "microfarads"],
  nf: ["nanofarad", "nanofarads"],
  pf: ["picofarad", "picofarads"],
  ohm: ["ohms", "ω"],
  ohms: ["ohm", "ω"],
  ω: ["ohm", "ohms"],
  k: ["kohm", "kohms", "kω"],
  kohm: ["kω", "kohms", "k"],
  kohms: ["kω", "kohm", "k"],
  kω: ["kohm", "kohms", "k"],
  r: ["ohm"],
  ma: ["milliamp", "milliamps"],
  ua: ["microamp", "microamps"],
  a: ["amp", "amps"],
  w: ["watt", "watts"],
  mw: ["milliwatt", "milliwatts"],
  hz: ["hertz"],
  khz: ["kilohertz"],
  mhz: ["megahertz"],
  ghz: ["gigahertz"],
  mm: ["millimetre", "millimeter", "millimetres", "millimeters"],
  cm: ["centimetre", "centimeter", "centimetres", "centimeters"],
  in: ["inch", "inches"],
  n: ["nf"],
  p: ["pf"],
  u: ["uf"],
  pct: ["%", "percent"],
  "%": ["pct", "percent"],
  s: ["sec", "secs", "second", "seconds"],
  ms: ["millisecond", "milliseconds"],
}

/**
 * Catalog synonyms. Keys and phrases are matched as substrings against
 * name / specs / description / category at half weight.
 */
const SYNONYMS: Record<string, string[]> = {
  "hc-sr04": ["ultrasonic"],
  hcsr04: ["ultrasonic"],
  ultrasonic: ["hc-sr04"],
  buzzer: ["piezo"],
  piezo: ["buzzer"],
  esp8266: ["nodemcu"],
  nodemcu: ["esp8266"],
  uno: ["arduino"],
  gsm: ["sim800l", "sim900"],
  l298n: ["motor driver"],
  l293d: ["motor driver"],
}

const STOPWORDS = new Set([
  "the", "a", "an", "of", "for", "and", "or", "with", "in", "on", "to", "by",
])

type Forms = { lc: string; ns: string; al: string }

function forms(s: string): Forms {
  const lc = s.toLowerCase()
  return {
    lc,
    ns: lc.replace(/\s+/g, ""),
    al: lc.replace(/µ/g, "u").replace(/[^a-z0-9]/g, ""),
  }
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

/** Substring with digit boundaries so "10" never matches inside "100". */
function boundaryIncludes(haystack: string, needle: string): boolean {
  const esc = escapeRegExp(needle)
  return new RegExp(`(^|[^0-9])${esc}([^0-9]|$)`).test(haystack)
}

/**
 * Tokenize a user query:
 * - lowercase, keep letters/digits/./µ/ω/%/- (so "hc-sr04", "0.47µf", "sot-23" stay whole)
 * - split on "/" and other punctuation ("3.3v/5v" → two tokens)
 * - merge adjacent number + known unit ("50 v" → "50v", "10 kΩ" → "10kω")
 * - drop stopwords
 */
function tokenizeQuery(q: string): string[] {
  const words = q
    .toLowerCase()
    .split(/[^a-z0-9.µω%/-]+/)
    .map((w) => w.replace(/^[./-]+|[./-]+$/g, ""))
    .filter(Boolean)

  const merged: string[] = []
  for (let i = 0; i < words.length; i++) {
    const w = words[i]
    if (!w) continue
    const next = words[i + 1]
    if (next && /^\d+(\.\d+)?$/.test(w) && KNOWN_UNITS.has(next)) {
      merged.push(w + next)
      i++
    } else {
      merged.push(w)
    }
  }
  return merged.filter((t) => !STOPWORDS.has(t))
}

/** All match needles for one query token (raw + spaced + unit aliases). */
function tokenNeedles(tok: string): Forms[] {
  const out: Forms[] = [forms(tok)]
  const m = tok.match(/^(\d+(?:\.\d+)?)([a-zµω%]+)$/)
  const num = m?.[1]
  const unit = m?.[2]
  if (num && unit) {
    out.push(forms(`${num} ${unit}`))
    for (const alias of UNIT_ALIASES[unit] ?? []) {
      out.push(forms(`${num} ${alias}`))
    }
  } else {
    for (const alias of UNIT_ALIASES[tok] ?? []) {
      out.push(forms(alias))
    }
  }
  return out
}

/** Does any needle form hit the field? */
function matchField(needles: Forms[], field: Forms, rawToken: string): boolean {
  const pureNumeric = /^\d+(\.\d+)?$/.test(rawToken)
  const digitStart = /^\d/.test(rawToken)
  for (const n of needles) {
    if (pureNumeric) {
      if (n.lc && boundaryIncludes(field.lc, n.lc)) return true
      if (n.ns && boundaryIncludes(field.ns, n.ns)) return true
      continue
    }
    if (digitStart) {
      if (n.lc.length >= 2 && boundaryIncludes(field.lc, n.lc)) return true
      if (n.ns.length >= 2 && boundaryIncludes(field.ns, n.ns)) return true
      if (n.al.length >= 2 && boundaryIncludes(field.al, n.al)) return true
      continue
    }
    if (n.lc.length >= 2 && field.lc.includes(n.lc)) return true
    if (n.ns.length >= 2 && field.ns.includes(n.ns)) return true
    if (n.al.length >= 2 && field.al.includes(n.al)) return true
  }
  return false
}

/* ------------------------------------------------------------------ *
 * Index
 * ------------------------------------------------------------------ */

type IndexedSpec = {
  label: string
  value: string
  labelForms: Forms
  valueForms: Forms
}

type IndexedProduct = {
  product: ProductWithCategory
  nameForms: Forms
  nameTokens: Set<string>
  descForms: Forms
  catForms: Forms
  specs: IndexedSpec[]
  specTextForms: Forms
}

const TTL_MS = 60_000
let cache: { at: number; items: IndexedProduct[] } | null = null

function specPairs(raw: unknown): Array<{ label: string; value: string }> {
  if (!Array.isArray(raw)) return []
  const out: Array<{ label: string; value: string }> = []
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue
    const e = entry as { label?: unknown; material?: unknown; pieces?: unknown }
    if (typeof e.label !== "string" || !e.label.trim()) continue
    const value =
      typeof e.material === "string" && e.material.trim()
        ? e.material
        : typeof e.pieces === "number"
          ? `${e.pieces}`
          : ""
    out.push({ label: e.label.trim(), value: value.trim() })
  }
  return out
}

function indexProduct(product: ProductWithCategory): IndexedProduct {
  const specs: IndexedSpec[] = specPairs(product.specifications).map((s) => ({
    label: s.label,
    value: s.value,
    labelForms: forms(s.label),
    valueForms: forms(s.value),
  }))
  const desc = [product.shortDesc, product.description ?? ""].join(" ")
  const cat = `${product.category.name} ${product.category.slug}`
  const specText = specs.map((s) => `${s.label} ${s.value}`).join(" ")
  const nameTokens = new Set(
    product.name
      .toLowerCase()
      .split(/[^a-z0-9.]+/)
      .filter(Boolean),
  )
  return {
    product,
    nameForms: forms(product.name),
    nameTokens,
    descForms: forms(desc),
    catForms: forms(cat),
    specs,
    specTextForms: forms(specText),
  }
}

async function getIndexedProducts(): Promise<IndexedProduct[]> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.items
  const rows = await prisma.diyProduct.findMany({
    where: { isActive: true },
    include: {
      category: { select: { id: true, name: true, slug: true } },
    },
    orderBy: { sortOrder: "asc" },
  })
  cache = { at: Date.now(), items: rows.map(indexProduct) }
  return cache.items
}

/** Drop the cached index (admin product create/update/delete). */
export function invalidateProductSearchIndex(): void {
  cache = null
}

/* ------------------------------------------------------------------ *
 * Scoring
 * ------------------------------------------------------------------ */

export type ProductHit = {
  product: ProductWithCategory
  score: number
  reasons: string[]
}

type Scored = { score: number; reasons: string[] }

function scoreOne(
  idx: IndexedProduct,
  tokens: string[],
  fullLc: string,
): Scored | null {
  let score = 0
  let matchedCount = 0
  const reasons: string[] = []
  const seenReasons = new Set<string>()

  const addReason = (r: string) => {
    if (!r || seenReasons.has(r)) return
    seenReasons.add(r)
    if (reasons.length < 2) reasons.push(r)
  }

  for (const tok of tokens) {
    const needles = tokenNeedles(tok)
    let hit = false

    if (matchField(needles, idx.nameForms, tok)) {
      score += 9
      hit = true
      if (idx.nameTokens.has(tok)) score += 3
    }

    for (const spec of idx.specs) {
      if (spec.value && matchField(needles, spec.valueForms, tok)) {
        score += 8
        hit = true
        addReason(`${spec.label}: ${spec.value}`)
      } else if (matchField(needles, spec.labelForms, tok)) {
        score += 4
        hit = true
      }
    }

    if (matchField(needles, idx.descForms, tok)) {
      score += 5
      hit = true
    }

    if (matchField(needles, idx.catForms, tok)) {
      score += 3
      hit = true
    }

    for (const phrase of SYNONYMS[tok] ?? []) {
      const pf = forms(phrase)
      const inSpecs = idx.specs.some(
        (s) =>
          matchField([pf], s.valueForms, phrase) ||
          matchField([pf], s.labelForms, phrase),
      )
      if (
        matchField([pf], idx.nameForms, phrase) ||
        matchField([pf], idx.descForms, phrase) ||
        matchField([pf], idx.catForms, phrase) ||
        inSpecs
      ) {
        score += 4
        hit = true
      }
    }

    if (hit) matchedCount++
  }

  if (tokens.length === 0) return null

  // Require most tokens to match (single token: that one).
  const required = Math.max(1, Math.ceil(tokens.length * 0.6))
  if (matchedCount < required) return null

  score += matchedCount * 6

  if (fullLc.length >= 4) {
    if (idx.nameForms.lc.includes(fullLc)) score += 25
    else if (idx.specTextForms.lc.includes(fullLc)) score += 12
    else if (idx.descForms.lc.includes(fullLc)) score += 8
  }

  return { score, reasons }
}

/* ------------------------------------------------------------------ *
 * Public API
 * ------------------------------------------------------------------ */

export async function searchProductsRanked(
  q: string,
  limit = 10,
): Promise<{ results: ProductHit[]; total: number }> {
  const trimmed = q.trim().toLowerCase()
  const tokens = tokenizeQuery(trimmed)
  if (tokens.length === 0) return { results: [], total: 0 }

  const items = await getIndexedProducts()
  const hits: ProductHit[] = []
  for (const idx of items) {
    const scored = scoreOne(idx, tokens, trimmed)
    if (!scored) continue
    hits.push({
      product: idx.product,
      score: scored.score,
      reasons: scored.reasons,
    })
  }

  type SortableProduct = ProductWithCategory & {
    isFeatured?: boolean
    sortOrder?: number
  }
  hits.sort((a, b) => {
    const pa = a.product as SortableProduct
    const pb = b.product as SortableProduct
    return (
      b.score - a.score ||
      Number(pb.isFeatured ?? false) - Number(pa.isFeatured ?? false) ||
      (pa.sortOrder ?? 0) - (pb.sortOrder ?? 0)
    )
  })

  return { results: hits.slice(0, limit), total: hits.length }
}
