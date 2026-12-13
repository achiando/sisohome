import path from "node:path"
import dotenv from "dotenv"

/**
 * Backfill DiyProduct.brand from the only honest sources in the data:
 *   1. per-row specifications pairs labelled Brand / Manufacturer / Make
 *   2. a curated first-token brand dictionary mined from product names
 *
 * Usage:
 *   tsx src/backfill-brand.ts           dry-run: print coverage report
 *   tsx src/backfill-brand.ts --apply   write values into NULL brand cells only
 *
 * Re-runnable: never overwrites an existing brand. Run again after re-seeds
 * (seed-diy's upsert does not touch brand, so only brand-new rows come back null).
 */
const APPLY = process.argv.includes("--apply")

const packageRoot = path.resolve(import.meta.dirname, "..")
dotenv.config({ path: path.join(packageRoot, ".env") })
dotenv.config({ path: path.join(packageRoot, "../../apps/diy/.env") })

const { prisma } = await import("./index")

/**
 * Curated from mined first-token frequency lists (counts >= 2) plus spec-sheet
 * brand values. Allowlist only — generics like Resistor/Digital/Power are
 * deliberately absent; a wrong brand is worse than a missing one (the feed
 * falls back to the store brand for null).
 */
const BRANDS: Record<string, string> = {
  // mined from names
  raspberry: "Raspberry Pi",
  "raspberry pi": "Raspberry Pi",
  arduino: "Arduino",
  acebott: "ACEBOTT",
  "uni-t": "UNI-T",
  whalesbot: "WhalesBot",
  nelkit: "NELKIT",
  atten: "ATTEN",
  sharp: "Sharp",
  lilypad: "LilyPad",
  emax: "EMAX",
  siemens: "Siemens",
  atmel: "Atmel",
  omron: "OMRON",
  skyrc: "SkyRC",
  xbee: "XBee",
  imax: "iMAX",
  energizer: "Energizer",
  flysky: "Flysky",
  mixza: "MIXZA",
  mechanic: "Mechanic",
  ttgo: "TTGO",
  teensy: "Teensy",
  ublox: "u-blox",
  dji: "DJI",
  sparkfun: "SparkFun",
  mastech: "Mastech",
  matek: "Matek",
  xiaomi: "Xiaomi",
  adafruit: "Adafruit",
  bourns: "Bourns",
  creality: "Creality",
  daly: "DALY",
  dell: "Dell",
  dragino: "Dragino",
  ftdi: "FTDI",
  hantek: "Hantek",
  "hi-link": "Hi-Link",
  lilygo: "LILYGO",
  liitokala: "LiitoKala",
  makeblock: "Makeblock",
  maxbotix: "MaxBotix",
  nextion: "Nextion",
  openmv: "OpenMV",
  runcam: "RunCam",
  sony: "Sony",
  televes: "Televes",
  towerpro: "TowerPro",
  waveshare: "Waveshare",
  winbond: "Winbond",
  yi: "Yi",
  intllab: "INTLLAB",
  lolin: "Lolin",
  phidget: "Phidget",
  sandisk: "SanDisk",
  jst: "JST",
  dupont: "DuPont",
  "mean well": "Mean Well",
  lg: "LG",
  baseus: "Baseus",
  m5stack: "M5Stack",
  dfrobot: "DFRobot",
  elegoo: "ELEGOO",
  seeed: "Seeed Studio",
  // spec-sheet brands that also lead other names
  fairchild: "Fairchild",
  "texas instruments": "Texas Instruments",
  "international rectifier": "International Rectifier",
  "advanced monolithic systems": "Advanced Monolithic Systems",
  chanzon: "CHANZON",
  sonoff: "SONOFF",
  "ai-thinker": "Ai-Thinker",
  pkcell: "PKCELL",
  lobot: "LOBOT",
  thermopro: "ThermoPro",
  springrc: "SpringRC",
  "ds servo": "DS Servo",
  "readytosky": "Readytosky",
  "wealth metal": "WEALTH METAL",
  "uf-tools": "UF-TOOLS",
  stmicroelectronics: "STMicroelectronics",
}

const SPEC_LABELS = new Set(["brand", "manufacturer", "make", "brand name", "manufacturer name"])

function cleanSpecBrand(raw: string): string | null {
  let v = raw.trim()
    .replace(/^[:\-–—.\s]+/, "")
    .replace(/[\s:;,\-–—]+$/, "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\s*-\s*/g, "-")
  if (v.length < 2 || v.length > 40) return null
  if (!/[A-Za-z]/.test(v)) return null
  if (
    /part#|output configuration|sold in units|specification|details|convenient|manufacturer part/i.test(v)
  )
    return null
  const letters = (v.match(/[A-Za-z]/g) || []).length
  if (letters / v.length < 0.5) return null
  return v
}

function normalizeToken(tok: string): string {
  return tok
    .replace(/[.,;:]+$/, "")
    .replace(/[–—]/g, "-")
    .split("/")[0]
    .trim()
}

type Source = "spec" | "dict" | null

function dictLookup(name: string): string | null {
  const parts = name.split(/\s+/).filter(Boolean)
  if (parts.length === 0) return null
  const t1 = normalizeToken(parts[0]).toLowerCase()
  const t2 = parts[1] ? normalizeToken(parts[1]).toLowerCase() : ""
  if (t2) {
    const two = `${t1} ${t2}`
    if (BRANDS[two]) return BRANDS[two]
  }
  if (BRANDS[t1]) return BRANDS[t1]
  return null
}

const products = await prisma.diyProduct.findMany({
  where: { isActive: true },
  select: { id: true, name: true, brand: true, specifications: true },
})

let preExisting = 0
let fromSpec = 0
let fromDict = 0
let stillNull = 0
const fills: { id: string; brand: string; source: Source; name: string }[] = []
const brandCounts = new Map<string, number>()
const nullFirstTokens = new Map<string, number>()

for (const p of products) {
  if (p.brand) {
    preExisting++
    continue
  }
  let brand: string | null = null
  let source: Source = null

  const specs = Array.isArray(p.specifications) ? p.specifications : []
  for (const pair of specs) {
    const label = String((pair as { label?: unknown }).label ?? "").toLowerCase()
    if (!SPEC_LABELS.has(label)) continue
    const cleaned = cleanSpecBrand(String((pair as { material?: unknown }).material ?? ""))
    if (cleaned) {
      brand = cleaned
      source = "spec"
      break
    }
  }

  if (!brand) {
    const fromName = dictLookup(p.name)
    if (fromName) {
      brand = fromName
      source = "dict"
    }
  }

  if (brand && source) {
    fills.push({ id: p.id, brand, source, name: p.name })
    brandCounts.set(brand, (brandCounts.get(brand) ?? 0) + 1)
    if (source === "spec") fromSpec++
    else fromDict++
  } else {
    stillNull++
    const tok = normalizeToken(p.name.split(/\s+/)[0] ?? "") || "(empty)"
    nullFirstTokens.set(tok, (nullFirstTokens.get(tok) ?? 0) + 1)
  }
}

console.log(`\n=== brand backfill report${APPLY ? " (APPLIED)" : " (dry-run — pass --apply to write)"} ===`)
console.log(`active products:        ${products.length}`)
console.log(`already had brand:      ${preExisting}`)
console.log(`would fill from specs:  ${fromSpec}`)
console.log(`would fill from names:  ${fromDict}`)
console.log(`still null:             ${stillNull} (${((stillNull / products.length) * 100).toFixed(1)}%)`)
console.log(`coverage after apply:   ${(((products.length - stillNull) / products.length) * 100).toFixed(1)}%`)

console.log("\n-- top filled brands --")
for (const [b, n] of [...brandCounts].sort((a, b) => b[1] - a[1]).slice(0, 30))
  console.log(`  ${n}\t${b}`)

console.log("\n-- sample fills --")
for (const f of fills.slice(0, 12)) console.log(`  [${f.source}] ${f.brand}  ←  ${f.name.slice(0, 70)}`)

console.log("\n-- top remaining-null first tokens (future dictionary candidates) --")
for (const [t, n] of [...nullFirstTokens].sort((a, b) => b[1] - a[1]).slice(0, 30))
  console.log(`  ${n}\t${t}`)

if (APPLY && fills.length > 0) {
  const { Prisma } = await import("../generated/prisma/client")
  const BATCH = 200
  let written = 0
  for (let i = 0; i < fills.length; i += BATCH) {
    const batch = fills.slice(i, i + BATCH)
    const values = Prisma.join(
      batch.map((f) => Prisma.sql`(${f.id}::uuid, ${f.brand})`),
    )
    written += await prisma.$executeRaw`
      UPDATE diy_products AS p
      SET brand = v.brand, updated_at = NOW()
      FROM (VALUES ${values}) AS v(id, brand)
      WHERE p.id = v.id AND p.brand IS NULL`
  }
  console.log(`\n✓ wrote ${written} brand values`)
}

await prisma.$disconnect()
