/**
 * Convert the four scraped catalogs into one seed file plus a review report.
 *
 * Usage:
 *   cd packages/tijwa-db
 *   pnpm exec tsx src/convert-scraped.ts
 *
 * Outputs:
 *   data/seed-scraped.json    ScrapedRow[] (prices are pre-rule KSh)
 *   data/convert-report.md    counts, dedup log, fallbacks, previews
 */

import fs from "node:fs/promises"
import path from "node:path"
import { diyProducts, type DiySeedSpec } from "./seed-diy-data"

/* ================================================================== */
/* Types                                                               */
/* ================================================================== */

type Source = "pixelelectric" | "nerokas" | "ktechnics" | "universaltech"
type Availability = "in" | "out" | "unknown"
type Method = "explicit" | "keyword" | "fallback"

type Normalized = {
  source: Source
  sourceId: string
  name: string
  shortRaw: string
  descRaw: string
  priceCents: number
  availability: Availability
  categoryPath: string[]
  imageUrls: string[]
  sourceUrl: string
  index: number
}

type Draft = {
  raw: Normalized
  name: string
  slug: string
  shortDesc: string
  description: string
  imageQuery: string
  packN: number
  truncated: boolean
}

type Pair = { label: string; material: string }

type Resolved = {
  draft: Draft
  categorySlug: string
  method: Method
  specs: DiySeedSpec[]
  realSpec: boolean
}

export type ScrapedRow = {
  categorySlug: string
  name: string
  slug: string
  shortDesc: string
  description: string
  unit: string
  price: number
  specifications: DiySeedSpec[]
  images: { url: string; alt: string }[]
  isFeatured: boolean
  sortOrder: number
  seoTitle: string
  seoDesc: string
  source: Source
  sourceId: string
  sourceUrl: string
  sourcePriceCents: number
  sourceCategoryPath: string[]
  imageUrls: string[]
  imageQuery: string
  availability: Availability
  stockQty: number
  categoryMethod: Method
}

/* ================================================================== */
/* Constants                                                           */
/* ================================================================== */

const DATA_DIR = path.resolve(import.meta.dirname, "../data")
const OUT_JSON = path.join(DATA_DIR, "seed-scraped.json")
const OUT_REPORT = path.join(DATA_DIR, "convert-report.md")

const SOURCES: Source[] = [
  "pixelelectric",
  "nerokas",
  "ktechnics",
  "universaltech",
]

const SOURCE_PRIORITY: Record<Source, number> = {
  pixelelectric: 0,
  nerokas: 1,
  ktechnics: 2,
  universaltech: 3,
}

const SOURCE_LABEL: Record<Source, string> = {
  pixelelectric: "PE",
  nerokas: "NR",
  ktechnics: "KT",
  universaltech: "UT",
}

const STOCK_QTY = 10

const TARGETS: { slug: string; name: string }[] = [
  { slug: "starter-kits", name: "Starter Kits & Bundles" },
  { slug: "electronics-components", name: "Electronics Components" },
  { slug: "semiconductors", name: "Semiconductors & ICs" },
  { slug: "switches-connectors", name: "Switches & Connectors" },
  { slug: "sensors", name: "Sensors" },
  { slug: "modules-boards", name: "Modules & Boards" },
  { slug: "wireless-iot", name: "Wireless & IoT" },
  { slug: "prototyping", name: "Prototyping" },
  { slug: "electrical", name: "Electrical & Power" },
  { slug: "tools-workshop", name: "Tools & Workshop" },
  { slug: "enclosures-hardware", name: "Enclosures & Hardware" },
  { slug: "robotics-automation", name: "Robotics & Automation" },
  { slug: "power-energy", name: "Power & Energy" },
  { slug: "audio-display", name: "Audio & Display" },
  { slug: "3d-printing-cnc", name: "3D Printing & CNC" },
  { slug: "lab-trainers", name: "Lab Trainers" },
]

const TARGET_DISPLAY: Record<string, string> = Object.fromEntries(
  TARGETS.map((t) => [t.slug, t.name])
)

/* ================================================================== */
/* Utilities                                                           */
/* ================================================================== */

function decodeEntities(s: string): string {
  return s
    .replace(/&gt;/g, ">")
    .replace(/&lt;/g, "<")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(Number(d)))
    .replace(/&amp;/g, "&")
    .replace(/&[a-z]+;/gi, "")
}

function stripHtml(s: string): string {
  return decodeEntities(
    (s || "")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|div|li|tr|h[1-6])>/gi, "\n")
      .replace(/<[^>]+>/g, " ")
  )
}

function collapse(s: string): string {
  return s.replace(/\s+/g, " ").trim()
}

function cleanBody(raw: string): string {
  return stripHtml(raw || "")
    .split("\n")
    .map((l) => l.replace(/[ \t]+/g, " ").trim())
    .filter(Boolean)
    .join("\n")
    .trim()
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

function wordCap(s: string, max: number): string {
  if (s.length <= max) return s
  const cut = s.slice(0, max)
  const sp = cut.lastIndexOf(" ")
  return (sp > Math.floor(max / 2) ? cut.slice(0, sp) : cut)
    .replace(/[,\-–—(:;]+$/, "")
    .trim()
}

function truncateName(name: string, max = 80): string {
  return wordCap(name, max)
}

function firstSentence(text: string): string {
  const t = collapse(text)
  if (!t) return ""
  const m = t.match(/^.+?[.!?](?=\s+[A-Z"'’]|\s*$)/)
  const s = m ? m[0] : t
  return wordCap(s, 160)
}

function tidyShort(s: string): string {
  if (!s) return ""
  let t = s.trim()
  if (t.includes("|")) t = t.split("|")[0].trim()
  for (let i = 0; i < 3; i++) {
    const before = t
    t = t.replace(/\s+features?\s*[:|].*$/i, "").trim()
    t = t.replace(/^features?\s*[:|–—-]?\s*/i, "").trim()
    t = t.replace(/^(?:category|specifications?)\s*[:|–—-]?\s*/i, "").trim()
    if (t === before) break
  }
  if (/^(?:category|specifications?|features?)$/i.test(t)) t = ""
  if (t && t[0] >= "a" && t[0] <= "z") t = t[0].toUpperCase() + t.slice(1)
  return t
}

function detectPack(name: string): number {
  const explicit = name.match(/\bPack of (\d+)\b/i)
  if (explicit) return Number(explicit[1]) > 0 ? Number(explicit[1]) : 0
  const m = name.match(/(\d+)\s*(?:pcs|pc|pieces|pack)\b/i)
  if (m) {
    const n = Number(m[1])
    return n > 0 && n <= 100000 ? n : 0
  }
  return 0
}

function applyPriceRule(cents: number): number {
  if (cents <= 0) return 0
  return Math.round(cents * (cents > 50000 ? 1.3 : 1.5))
}

/* ================================================================== */
/* Stage 1 — normalize each source                                     */
/* ================================================================== */

async function readProducts(file: string): Promise<any[]> {
  const raw = JSON.parse(await fs.readFile(path.join(DATA_DIR, file), "utf8"))
  const arr = Array.isArray(raw) ? raw : raw.products
  if (!Array.isArray(arr)) throw new Error(`${file}: no products array`)
  return arr
}

function availabilityOf(v: unknown): Availability {
  if (v === "InStock") return "in"
  if (v === "OutOfStock") return "out"
  return "unknown"
}

function httpsUrls(list: unknown): string[] {
  if (!Array.isArray(list)) return []
  return list
    .map((u) => (typeof u === "string" ? u : null))
    .filter((u): u is string => !!u && /^https?:\/\//.test(u))
}

async function loadAll(): Promise<Normalized[]> {
  const out: Normalized[] = []

  const pe = await readProducts("pixelelectric.json")
  pe.forEach((p, i) => {
    const categoryPath = (Array.isArray(p.category_path)
      ? p.category_path
      : []
    )
      .filter(
        (s: unknown): s is string =>
          typeof s === "string" && !!s.trim() && s !== "more-categories"
      )
      .map((s: string) => s.trim())
    out.push({
      source: "pixelelectric",
      sourceId: String(p.product_id ?? p.id ?? i),
      name: String(p.title ?? ""),
      shortRaw: String(p.short_description ?? ""),
      descRaw: String(p.description ?? ""),
      priceCents: Math.round(Number(p.price_cents) || 0),
      availability: availabilityOf(p.availability),
      categoryPath,
      imageUrls: httpsUrls(p.images),
      sourceUrl: typeof p.url === "string" ? p.url : "",
      index: i,
    })
  })

  const nr = await readProducts("nerokas.json")
  nr.forEach((p, i) => {
    let categoryPath = (Array.isArray(p.category_path) ? p.category_path : [])
      .filter((s: unknown): s is string => typeof s === "string" && !!s.trim())
      .map((s: string) => s.trim())
    if (!categoryPath.length && typeof p.category_name === "string" && p.category_name.trim())
      categoryPath = [p.category_name.trim()]
    out.push({
      source: "nerokas",
      sourceId: String(p.product_id ?? p.sku ?? p.product_slug ?? i),
      name: String(p.title ?? ""),
      shortRaw: String(p.short_description ?? ""),
      descRaw: String(p.description ?? ""),
      priceCents: Math.round(Number(p.price_cents) || 0),
      availability: availabilityOf(p.availability),
      categoryPath,
      imageUrls: httpsUrls(p.images),
      sourceUrl: typeof p.url === "string" ? p.url : "",
      index: i,
    })
  })

  const kt = await readProducts("ktechnics.json")
  kt.forEach((p, i) => {
    const variants = Array.isArray(p.variants) ? p.variants : []
    const priceStr = variants[0]?.price
    const parsed = priceStr != null ? Number.parseFloat(String(priceStr)) : NaN
    const tags = (Array.isArray(p.tags) ? p.tags : [])
      .filter((t: unknown): t is string => typeof t === "string" && !!t.trim())
      .map((t: string) => t.trim())
    if (typeof p.product_type === "string" && p.product_type.trim())
      tags.push(p.product_type.trim())
    const images = (Array.isArray(p.images) ? p.images : [])
      .map((img: any) =>
        typeof img === "string" ? img : typeof img?.src === "string" ? img.src : null
      )
      .filter((u: any): u is string => !!u && /^https?:\/\//.test(u))
    out.push({
      source: "ktechnics",
      sourceId: String(p.id ?? i),
      name: String(p.title ?? ""),
      shortRaw: "",
      descRaw: String(p.body_html ?? ""),
      priceCents: Number.isFinite(parsed) ? Math.round(parsed * 100) : 0,
      availability: variants.length
        ? variants.some((v: any) => v?.available)
          ? "in"
          : "out"
        : "unknown",
      categoryPath: tags,
      imageUrls: images,
      sourceUrl:
        typeof p.handle === "string" && p.handle
          ? `https://www.ktechnics.com/products/${p.handle}`
          : "",
      index: i,
    })
  })

  const ut = await readProducts("universaltech.json")
  ut.forEach((p, i) => {
    const segments: string[] = []
    for (const c of Array.isArray(p.categories) ? p.categories : []) {
      if (typeof c !== "string") continue
      for (const seg of decodeEntities(c).split(">")) {
        const t = seg.trim()
        if (t) segments.push(t)
      }
    }
    const categoryPath = segments.filter(
      (s) => !/^(all products|uncategorized)$/i.test(s)
    )
    out.push({
      source: "universaltech",
      sourceId: String(p.product_id ?? i),
      name: String(p.title ?? ""),
      shortRaw: String(p.short_description ?? ""),
      descRaw: String(p.description ?? ""),
      priceCents: Math.round(Number(p.price_cents) || 0),
      availability: availabilityOf(p.availability),
      categoryPath,
      imageUrls: httpsUrls(p.images),
      sourceUrl: typeof p.url === "string" ? p.url : "",
      index: i,
    })
  })

  return out
}

/* ================================================================== */
/* Stage 2 — copy hygiene                                              */
/* ================================================================== */

function findBoilerplate(items: Normalized[]): Set<string> {
  const counts = new Map<string, number>()
  for (const n of items) {
    const v = collapse(stripHtml(n.shortRaw))
    if (v.length < 15) continue
    counts.set(v, (counts.get(v) ?? 0) + 1)
  }
  return new Set(
    [...counts.entries()]
      .filter(([, c]) => c >= 5)
      .map(([v]) => v)
  )
}

function hydrate(
  r: Normalized,
  boiler: Set<string>,
  stats: { noName: number; noSlug: number; boilerDiscarded: number; truncations: string[] }
): Draft | null {
  const name = collapse(decodeEntities(r.name))
  if (!name) {
    stats.noName++
    return null
  }

  const shortRaw = collapse(stripHtml(r.shortRaw))
  let usableShort = shortRaw
  if (shortRaw && boiler.has(shortRaw)) {
    stats.boilerDiscarded++
    usableShort = ""
  }

  const desc = cleanBody(r.descRaw)
  const shortBody = usableShort ? cleanBody(usableShort) : ""
  const bodyForShort = desc || shortBody || name

  let shortDesc = tidyShort(firstSentence(bodyForShort))
  if (shortDesc.length < 12) {
    const alt = tidyShort(firstSentence(shortBody))
    if (alt.length >= 12) shortDesc = alt
  }
  if (shortDesc.length < 12) shortDesc = wordCap(name.replace(/\s*\|\s*/g, " – "), 160)
  if (shortDesc && !/[.!?…]$/.test(shortDesc)) {
    shortDesc = wordCap(shortDesc, 159)
    if (shortDesc && !/[.!?…]$/.test(shortDesc)) shortDesc = `${shortDesc}.`
  }

  const description = desc || shortBody || name

  const packN = detectPack(name)
  const slugName =
    packN > 0 && !/\(Pack of \d+\)/i.test(name)
      ? `${name} (Pack of ${packN})`
      : name
  const slug = slugify(slugName)
  if (!slug) {
    stats.noSlug++
    return null
  }

  const truncated = name.length > 80
  if (truncated) stats.truncations.push(slug)

  const packSuffix = packN > 0 ? ` (Pack of ${packN})` : ""
  const baseName = name.replace(/\s*\(Pack of \d+\)\s*$/i, "").trim()
  let displayName = truncateName(baseName, 80 - packSuffix.length)
  if (packSuffix && !/\(Pack of \d+\)/.test(displayName))
    displayName = `${displayName}${packSuffix}`

  const imageQuery = name
    .replace(/\s*\((?:Pack of )?\d+\).*$/, "")
    .replace(/\s*\d+\s*(?:pcs|pc|pieces)\b.*$/i, "")
    .trim() || name

  return {
    raw: r,
    name: displayName,
    slug,
    shortDesc,
    description,
    imageQuery,
    packN,
    truncated,
  }
}

/* ================================================================== */
/* Stage 4 — category assignment                                      */
/* ================================================================== */

const PE_PATH_MAP: Record<string, string> = {
  "electronic-diy-projects-kits": "starter-kits",
  "electronic-components-kits": "starter-kits",
  "education-stem-kits": "starter-kits",
  "smart-automation-kits": "starter-kits",
  "robotic-arm-kits": "starter-kits",
  "sensor-kits": "sensors",
  "capacitors-kit": "electronics-components",
  "resistors-kit": "electronics-components",
  "workbench-tool-kits": "tools-workshop",
  "other-electronic-components": "electronics-components",
  "ceramic-capacitors": "electronics-components",
  "electrolytic-capacitors": "electronics-components",
  "capacitors": "electronics-components",
  "inductors": "electronics-components",
  "leds": "electronics-components",
  "smd-led": "electronics-components",
  "rgb-led": "electronics-components",
  "seven-ten-segment-led": "audio-display",
  "led-dot-matrix-display": "audio-display",
  "thermistors": "electronics-components",
  "thermistor": "electronics-components",
  "light-dependent-resistors-ldr": "electronics-components",
  "potentiometers": "electronics-components",
  "rotary-potentiometers": "electronics-components",
  "precision-potentiometers": "electronics-components",
  "photoresistors": "electronics-components",
  "piezo-buzzers": "audio-display",
  "piezo-buzzer-module": "audio-display",
  "diodes": "semiconductors",
  "schottky-diodes": "semiconductors",
  "fast-uf-recovery-rectifier-diodes": "semiconductors",
  "rectifiers": "semiconductors",
  "mosfets": "semiconductors",
  "mosfet-drivers-and-trigger-modules": "semiconductors",
  "darlington-transistors": "semiconductors",
  "transistors": "semiconductors",
  "amplifier-ic": "semiconductors",
  "amplifier-comparator-ic": "semiconductors",
  "logic-ics": "semiconductors",
  "logic-gate-ics": "semiconductors",
  "clock-and-timer-ic": "semiconductors",
  "clock-timing-ic": "semiconductors",
  "memory-ic": "semiconductors",
  "adc-dac-converter-ic": "semiconductors",
  "8-bit-microcontrollers-ic": "semiconductors",
  "voltage-driver-ic": "semiconductors",
  "drivers-interfaces-ic": "semiconductors",
  "temperature-humidity-ics": "semiconductors",
  "scr": "semiconductors",
  "linear-voltage-regulator-ic": "power-energy",
  "logic-level-converter": "modules-boards",
  "boards": "modules-boards",
  "development-boards": "modules-boards",
  "iot-development-boards": "modules-boards",
  "espressif-dev-boards-modules": "modules-boards",
  "ai-thinker-dev-boards-modules": "modules-boards",
  "raspberry-pi-pico": "modules-boards",
  "raspberry-pi-zero": "modules-boards",
  "raspberry-pi-4": "modules-boards",
  "raspberry-pi-5": "modules-boards",
  "raspberry-pi-computers": "modules-boards",
  "raspberry-pi-cameras-and-display": "modules-boards",
  "raspberry-pi-add-on-boards-hat": "modules-boards",
  "raspberry-pi-peripheral": "modules-boards",
  "raspberry-pi-case": "enclosures-hardware",
  "stm32-boards": "modules-boards",
  "micro-bit": "modules-boards",
  "lilypad-board": "modules-boards",
  "pic-boards-programmers": "tools-workshop",
  "boards-compatible-with-arduino": "modules-boards",
  "shield-for-arduino": "modules-boards",
  "usb-interface-module": "modules-boards",
  "zero-pcbs": "prototyping",
  "pcb-adapter": "prototyping",
  "pcb-receptacles": "switches-connectors",
  "signal-frequency-module": "modules-boards",
  "battery-charger-module": "power-energy",
  "solar-charger-module": "power-energy",
  "hi-link-power-supply-module-hlk": "power-energy",
  "hi-link-power-supply-module": "power-energy",
  "ac-to-dc-power-supply-module": "power-energy",
  "lora-module": "wireless-iot",
  "gsm-gprs-and-gnss-modules": "wireless-iot",
  "gsm-and-rf-antenna": "wireless-iot",
  "gsm-gprs": "wireless-iot",
  "bluetooth-and-nrf-modules": "wireless-iot",
  "xbee-zigbee-modules": "wireless-iot",
  "ir-and-rf-transmitters-and-receivers": "wireless-iot",
  "fpv-telemetry-trans-receiver": "wireless-iot",
  "drone-transmitter-and-receiver": "wireless-iot",
  "rc-receivers-for-drones-and-bots": "wireless-iot",
  "antennas": "wireless-iot",
  "antennas-gsm-gps": "wireless-iot",
  "gps-and-antennas": "wireless-iot",
  "rfid-readers-and-writers": "wireless-iot",
  "rfid-tags-cards": "wireless-iot",
  "iot-cameras": "wireless-iot",
  "rf-connectors": "wireless-iot",
  "smart-living": "wireless-iot",
  "sound-sensor-modules": "sensors",
  "multi-brand-ultrasonic-sensors": "sensors",
  "pir-ir-and-optical-sensor": "sensors",
  "proximity-sensor": "sensors",
  "ecg-emg-heart-rate-sensors": "sensors",
  "pressure-sensor": "sensors",
  "water-quality-sensors": "sensors",
  "soil-moisture-sensors": "sensors",
  "line-sensor": "sensors",
  "temperature-sensor-probes": "sensors",
  "light-color-sensor": "sensors",
  "light-sensor-module": "sensors",
  "light-color-optical-sensor": "sensors",
  "hall-sensor": "sensors",
  "thermocouples": "sensors",
  "flame-sensors": "sensors",
  "air-quality-sensor": "sensors",
  "current-sensor": "sensors",
  "photoelectric-sensor": "sensors",
  "load-sensor": "sensors",
  "force-and-flex-film-sensors": "sensors",
  "level-sensors": "sensors",
  "flow-sensors": "sensors",
  "rain-sensors": "sensors",
  "laser-distance-sensors": "sensors",
  "lidar-sensor": "sensors",
  "voltage-sensor": "sensors",
  "current-voltage": "sensors",
  "biometric-fingerprint-sensor": "sensors",
  "smart-iot-sensors": "sensors",
  "color-sensors": "sensors",
  "rotary-encoder": "sensors",
  "water-tds-ph-flow-level-sensor": "sensors",
  "hall-switches-keypads": "sensors",
  "ultrasonic-humidifier-module": "sensors",
  "potentiometer-module": "modules-boards",
  "tactile-switches": "switches-connectors",
  "rocker-switches": "switches-connectors",
  "limit-switch": "switches-connectors",
  "plastic-push-button-switch": "switches-connectors",
  "metal-push-button-switches": "switches-connectors",
  "sip-dip-switches": "switches-connectors",
  "dc-jacks": "switches-connectors",
  "plugs-connectors": "switches-connectors",
  "pct-wire-connectors": "switches-connectors",
  "female-housing-connector-with-cable": "switches-connectors",
  "drone-and-battery-connectors": "switches-connectors",
  "fuse-carriers": "switches-connectors",
  "pluggable-terminal-blocks": "switches-connectors",
  "test-leads-and-snap-connectors": "tools-workshop",
  "power-relays": "switches-connectors",
  "solid-state-relays": "switches-connectors",
  "solid-state-relay-modules": "switches-connectors",
  "electro-mechanical-relay-modules": "switches-connectors",
  "time-delay-relay-modules": "switches-connectors",
  "iot-wifi-and-rf-relay-module": "switches-connectors",
  "ic-socket": "switches-connectors",
  "buck-converter-step-down": "power-energy",
  "buck-converter": "power-energy",
  "boost-converter": "power-energy",
  "smps": "power-energy",
  "solar-panels-and-controllers": "power-energy",
  "battery-chargers": "power-energy",
  "multi-brand-battery-chargers": "power-energy",
  "skyrc-charger-discharger-accessories": "power-energy",
  "1-cell-li-ion-battery-pack-3-6v-4-2v": "power-energy",
  "3-cell-li-ion-battery-pack-11-1v-12-6v": "power-energy",
  "4-cell-li-ion-battery-pack-14-8v-16-8v": "power-energy",
  "6-cell-li-ion-battery-pack-22-2v-25-2v": "power-energy",
  "li-ion-cylindrical-battery-cell": "power-energy",
  "hardware-battery-management-system": "power-energy",
  "lifepo4-lfp-hardware-bms-modules": "power-energy",
  "battery-protection-board": "power-energy",
  "battery-spacers": "power-energy",
  "battery-insulations-cable-gland": "power-energy",
  "automotive-fuse-and-circuit-breaker": "power-energy",
  "fuses-with-leads": "power-energy",
  "fuse-wire": "power-energy",
  "thermal-resistor-fuse": "power-energy",
  "thermostats": "power-energy",
  "chassis-mount-transformers": "power-energy",
  "raspberry-pi-power-supplies-and-cables": "power-energy",
  "power-adapter": "power-energy",
  "chargers": "power-energy",
  "voltage-checker": "tools-workshop",
  "digital-voltage-current-and-frequency-meter": "tools-workshop",
  "acebott-robots": "robotics-automation",
  "towerpro-servo-motors": "robotics-automation",
  "multi-brand-servo-motors": "robotics-automation",
  "motors": "robotics-automation",
  "small-dc-motors": "robotics-automation",
  "dc-jgb37-520-geared-motors": "robotics-automation",
  "dc-25ga-370-geared-motors": "robotics-automation",
  "other-dc-geared-motors": "robotics-automation",
  "n20-metal-gear-motors": "robotics-automation",
  "stepper-motor-driver": "robotics-automation",
  "stepper-motor-drivers": "robotics-automation",
  "3d-printer-motor-drivers": "3d-printing-cnc",
  "servo-motor-drivers": "robotics-automation",
  "speed-controllers-esc": "robotics-automation",
  "motor-couplings": "robotics-automation",
  "motor-mounting-bracket": "robotics-automation",
  "motor-mounting-brackets": "robotics-automation",
  "motor-gears": "robotics-automation",
  "rc-car-wheel": "robotics-automation",
  "rc-wheels": "robotics-automation",
  "caster-wheel": "robotics-automation",
  "gripper-arm": "robotics-automation",
  "linear-actuators": "robotics-automation",
  "flight-controller": "robotics-automation",
  "flight-controller-accessories": "robotics-automation",
  "drone-frame-parts": "robotics-automation",
  "propeller-accessories": "robotics-automation",
  "triblades": "robotics-automation",
  "frames": "robotics-automation",
  "safeconnect-battery-harness": "power-energy",
  "pla": "3d-printing-cnc",
  "abs": "3d-printing-cnc",
  "abs-plus": "3d-printing-cnc",
  "glow-in-dark": "3d-printing-cnc",
  "3d-printer-extruder-kit": "3d-printing-cnc",
  "other-3d-printer-accessories": "3d-printing-cnc",
  "3d-printer-nozzle": "3d-printing-cnc",
  "3d-printer-resins": "3d-printing-cnc",
  "3d-printer-cnc-parts": "3d-printing-cnc",
  "3d-printer-coupling": "3d-printing-cnc",
  "3d-printer-display-controllers": "3d-printing-cnc",
  "3d-printer-kits": "3d-printing-cnc",
  "diy-3d-printer-kits": "3d-printing-cnc",
  "belt-pulleys": "3d-printing-cnc",
  "timing-belt-and-pulley": "3d-printing-cnc",
  "linear-motion-bearings": "3d-printing-cnc",
  "smooth-rods": "3d-printing-cnc",
  "lead-screw": "3d-printing-cnc",
  "lead-screw-and-nut": "3d-printing-cnc",
  "linear-rail-guides": "3d-printing-cnc",
  "couplings-bearings": "3d-printing-cnc",
  "aluminium-extrusion-and-accessories": "3d-printing-cnc",
  "drill-machine-and-bits": "tools-workshop",
  "drill-accessories": "tools-workshop",
  "hand-power-tools": "tools-workshop",
  "pliers-and-tweezers": "tools-workshop",
  "soldering-stands-and-support": "tools-workshop",
  "solder-wires-and-flux": "tools-workshop",
  "soldering-stations": "tools-workshop",
  "soldering-irons": "tools-workshop",
  "screwdrivers-and-sets": "tools-workshop",
  "wire-cutter-stripper": "tools-workshop",
  "glue-gun-sticks": "tools-workshop",
  "measuring-scales-and-tapes": "tools-workshop",
  "digital-multimeters": "tools-workshop",
  "ammeter-voltmeter-multimeter": "tools-workshop",
  "digital-clamp-meters": "tools-workshop",
  "digital-lcr-meters": "tools-workshop",
  "oscilloscopes-generators": "tools-workshop",
  "oscilloscope-signal-generator-module": "tools-workshop",
  "oscilloscope-signal-generator": "tools-workshop",
  "instruments-tools": "tools-workshop",
  "endoscopes-microscopes": "tools-workshop",
  "other-measuring-instruments": "tools-workshop",
  "microwave-test-benches": "lab-trainers",
  "robotic-trainers": "lab-trainers",
  "mechatronics-trainers": "lab-trainers",
  "pneumatic-trainers": "lab-trainers",
  "hydraulic-trainers": "lab-trainers",
  "analog-electronics": "lab-trainers",
  "communication": "lab-trainers",
  "biomedical": "lab-trainers",
  "antenna-satellite-gps-radar": "lab-trainers",
  "electrical-machine-lab": "lab-trainers",
  "box-bracket-and-nuts": "enclosures-hardware",
  "cable-zip-ties": "enclosures-hardware",
  "sleeves": "enclosures-hardware",
  "pvc-heat-shrink-sleeve": "enclosures-hardware",
  "heat-shrink-1mm-10mm": "enclosures-hardware",
  "5-mm-to-10-mm": "enclosures-hardware",
  "aluminium-heat-sink": "enclosures-hardware",
  "nickel-strip-and-bus-bar": "power-energy",
  "cases-accessories": "enclosures-hardware",
  "cases-cables-for-arduino": "enclosures-hardware",
  "18-to-22-awg": "electrical",
  "12-to-16-awg": "electrical",
  "24-to-30-awg": "electrical",
  "pvc-wire": "electrical",
  "wearable-electronic": "electronics-components",
  "segment-displays": "audio-display",
  "display": "audio-display",
  "speakers-transducers": "audio-display",
}

const NR_MAP: Record<string, string> = {
  "carbon film & metal film resistors": "electronics-components",
  "prototyping tools": "prototyping",
  "smd resistor": "electronics-components",
  "tools": "tools-workshop",
  "hardware accesories": "enclosures-hardware",
  "segment displays": "audio-display",
  "raspberry pi accessories": "modules-boards",
  "lithium batteries, chargers and accesories": "power-energy",
  "74 series": "semiconductors",
  "leds": "electronics-components",
  "adapters and power supplies": "power-energy",
  "voltage regulators": "power-energy",
  "proximity sensors": "sensors",
  "gas & liquid sensors": "sensors",
  "smd capacitor": "electronics-components",
  "relays": "switches-connectors",
  "ceramic disc capacitors": "electronics-components",
  "diodes": "semiconductors",
  "temperature, humidity, air quality": "sensors",
  "battery/power management ics": "power-energy",
  "jumper wires": "prototyping",
  "potentiometers": "electronics-components",
  "servo motors": "robotics-automation",
  "push buttons & switches": "switches-connectors",
  "rfid/ rf/ wifi devices": "wireless-iot",
  "connectors": "switches-connectors",
  "flex/force/pressure": "sensors",
  "robotics & aeronautics": "robotics-automation",
  "lora sigfox nb-iot": "wireless-iot",
  "gps/gsm/gprs devices": "wireless-iot",
  "header pins and idc connectors": "switches-connectors",
  "atmel microcontrollers": "semiconductors",
  "capacitors": "electronics-components",
  "sensors": "sensors",
  "resistors": "electronics-components",
  "motor drivers": "robotics-automation",
  "inductors": "electronics-components",
  "led panels & accesories": "audio-display",
  "ic connectors": "switches-connectors",
  "mosfets": "semiconductors",
  "robot chassis": "robotics-automation",
  "fuses": "power-energy",
  "espressif esp8266 esp32": "wireless-iot",
  "solenoid devices": "electrical",
  "bluetooth & infrared devices": "wireless-iot",
  "antennae": "wireless-iot",
  "solar": "power-energy",
  "enclosures": "enclosures-hardware",
  "arduino shields": "modules-boards",
  "integrated circuits": "semiconductors",
  "usb cables": "electrical",
  "pic microcontrollers": "semiconductors",
  "programmers": "tools-workshop",
  "brushed dc motors": "robotics-automation",
  "crystals": "semiconductors",
  "operational amplifiers & instrumentation amplifiers": "semiconductors",
  "light & sound": "audio-display",
  "lcd displays": "audio-display",
  "stepper motors": "robotics-automation",
  "electronic components": "electronics-components",
  "biometrics": "sensors",
  "action cameras & accesories": "audio-display",
  "arduino-compatible boards": "modules-boards",
  "cameras": "audio-display",
  "pumps": "electrical",
  "arduino": "modules-boards",
  "raspberry pi boards": "modules-boards",
  "electrolytic capacitor": "electronics-components",
  "xbee/zigbee": "wireless-iot",
  "audio": "audio-display",
  "cmos 4000 series": "semiconductors",
  "dac/adc": "semiconductors",
  "motors and actuators": "robotics-automation",
  "plcs": "lab-trainers",
  "flight controllers": "robotics-automation",
  "wireless devices": "wireless-iot",
  "displays": "audio-display",
  "nfc": "wireless-iot",
  "steam/stem kits in kenya": "starter-kits",
  "rs232/422/423/485": "modules-boards",
  "2n series": "semiconductors",
  "transistors": "semiconductors",
  "bc series": "semiconductors",
  "raspberry pi": "modules-boards",
  "starter kits": "starter-kits",
  "memory ic": "semiconductors",
  "radios and receivers": "wireless-iot",
  "dc fans": "electrical",
  "gyro & accelerometers": "sensors",
  "polyester mylar film capacitors": "electronics-components",
  "brushless dc motors": "robotics-automation",
  "breadboards": "prototyping",
  "real time clock rtc": "modules-boards",
  "stm32 development boards": "modules-boards",
  "tip series": "semiconductors",
  "etape liquid level sensors": "sensors",
  "optocouplers": "semiconductors",
  "power resistors": "electronics-components",
  "triacs diacs": "semiconductors",
  "hall effect current sensor": "sensors",
  "automotive": "electrical",
  "speed controllers for brushless motors": "robotics-automation",
  "microcontrollers": "semiconductors",
  "beagle bone": "modules-boards",
  "magnets": "enclosures-hardware",
  "buzzers": "audio-display",
  "keypads": "switches-connectors",
  "copper board & proto-boards": "prototyping",
  "linear actuators": "robotics-automation",
  "3d printers and accessories": "3d-printing-cnc",
  "comparators": "semiconductors",
  "photoresistors": "electronics-components",
  "ethernet controller": "modules-boards",
  "tantalum capacitors": "electronics-components",
  "thyristors": "semiconductors",
}

const UT_MAP: Record<string, string> = {
  "intergrated circuit(ic)": "semiconductors",
  "mosfets": "semiconductors",
  "transistor": "semiconductors",
  "networking": "wireless-iot",
  "public address": "audio-display",
  "tools and power equipments": "tools-workshop",
  "sensors": "sensors",
  "diy module": "modules-boards",
  "stem kits and project kits": "starter-kits",
  "splitters": "audio-display",
  "switches and extenders": "switches-connectors",
  "amplifiers": "audio-display",
  "indoor and outdoor speakers": "audio-display",
  "converters": "power-energy",
  "spare parts": "electrical",
  "batteries": "power-energy",
  "electrolytic capacitors": "electronics-components",
  "adapters/chargers": "power-energy",
  "meters": "tools-workshop",
  "workshop and phone repair tools": "tools-workshop",
  "transformers and regulators": "power-energy",
  "cables": "electrical",
  "diode": "semiconductors",
  "diodes": "semiconductors",
  "microphones": "audio-display",
  "speaker woofer": "audio-display",
  "audio accessories": "audio-display",
  "ceiling speakers": "audio-display",
  "analog and digital tv spare parts": "audio-display",
  "stepdown transformers": "power-energy",
  "modulators and signal accessories": "audio-display",
  "speaker woofer accessories": "audio-display",
  "jacks": "switches-connectors",
  "crossover parts": "audio-display",
  "fuse": "power-energy",
  "kettle parts": "electrical",
  "capacitors": "electronics-components",
  "microwave parts": "electrical",
  "wall mount speakers": "audio-display",
  "car accessories": "electrical",
  "resistor": "electronics-components",
  "usb cable": "electrical",
  "knobs": "electronics-components",
  "ceramic capacitor": "electronics-components",
  "fridge parts": "electrical",
  "light emitting diode": "electronics-components",
  "subwoofer parts": "audio-display",
  "motor capacitors": "electronics-components",
  "temperature fuses": "power-energy",
  "tweeter capacitor": "audio-display",
}

const KT_TAG_MAP: Record<string, string> = {
  sensor: "sensors",
  sensors: "sensors",
  ic: "semiconductors",
  batteries: "power-energy",
  motor: "robotics-automation",
  motors: "robotics-automation",
  i2c: "modules-boards",
  "development boards": "modules-boards",
  soldering: "tools-workshop",
  "dc/dc": "power-energy",
  "ac/dc": "power-energy",
  uart: "modules-boards",
  voltage: "power-energy",
  display: "audio-display",
  temperature: "sensors",
  current: "sensors",
  relay: "switches-connectors",
  relays: "switches-connectors",
  spi: "modules-boards",
  infrared: "sensors",
  lcd: "audio-display",
  led: "electronics-components",
  multimeter: "tools-workshop",
  gsm: "wireless-iot",
  chargers: "power-energy",
  robotics: "robotics-automation",
  socket: "switches-connectors",
  sockets: "switches-connectors",
  bms: "power-energy",
  capacitor: "electronics-components",
  capacitors: "electronics-components",
  transistor: "semiconductors",
  transistors: "semiconductors",
  gas: "sensors",
  microcontollers: "semiconductors",
  microcontrollers: "semiconductors",
  "servo motor": "robotics-automation",
  "servo motors": "robotics-automation",
  servo: "robotics-automation",
  keypad: "switches-connectors",
  keypads: "switches-connectors",
  ssr: "switches-connectors",
  pwm: "modules-boards",
  meter: "tools-workshop",
  meters: "tools-workshop",
  resistor: "electronics-components",
  resistors: "electronics-components",
  gps: "wireless-iot",
  cnc: "3d-printing-cnc",
  stepper: "robotics-automation",
  "stepper motor": "robotics-automation",
  wheel: "robotics-automation",
  wheels: "robotics-automation",
  pcb: "prototyping",
  solar: "power-energy",
  thermostat: "power-energy",
  bluetooth: "wireless-iot",
  rectifier: "semiconductors",
  smd: "electronics-components",
  rs485: "modules-boards",
  rs232: "modules-boards",
  sound: "audio-display",
  touch: "audio-display",
  "line tracker": "sensors",
  lora: "wireless-iot",
  "electronic components": "electronics-components",
  "geared motor": "robotics-automation",
  "geared motors": "robotics-automation",
  connector: "switches-connectors",
  connectors: "switches-connectors",
  casing: "enclosures-hardware",
  casings: "enclosures-hardware",
  diode: "semiconductors",
  diodes: "semiconductors",
  mosfet: "semiconductors",
  mosfets: "semiconductors",
  inductor: "electronics-components",
  inductors: "electronics-components",
  moisture: "sensors",
  tft: "audio-display",
  oled: "audio-display",
  pump: "electrical",
  pumps: "electrical",
  "arduino boards": "modules-boards",
  "pan-and-tilt": "robotics-automation",
  oscilloscope: "tools-workshop",
  "water level": "sensors",
  wire: "prototyping",
  wires: "prototyping",
  "raspberry pi pico": "modules-boards",
  "raspberry pi zero": "modules-boards",
  "raspberry pi 4": "modules-boards",
  "raspberry pi 5": "modules-boards",
  "brushless motor": "robotics-automation",
  "servo tester": "tools-workshop",
  "clamp meter": "tools-workshop",
  "0603": "electronics-components",
  button: "switches-connectors",
  buttons: "switches-connectors",
}

const MAPS: Record<Source, Record<string, string>> = {
  pixelelectric: PE_PATH_MAP,
  nerokas: NR_MAP,
  ktechnics: KT_TAG_MAP,
  universaltech: UT_MAP,
}

const KEYWORD_RULES: [RegExp, string][] = [
  [/\btrain(?:ers?|ing|ings)\b|\blaborator(?:y|ies)\b|characteristics with\b/, "lab-trainers"],
  [/3d[\s-]?print|\bpla\b|filament|extruder|hot[\s-]?end|nozzle|\bcnc\b|\bgt2\b|timing belt|pulley|linear (?:ball )?bearing|smooth rod|lead screw|rail guide/, "3d-printing-cnc"],
  [/\brobots?\b|chassis|servo|\bmotors?\b|\bmotor\b|motor[\s-]?driver|\bwheels?\b|\bwheel\b|\bdrone\b|flight controller|actuator|geared motor|\besc\b|\bgripper\b|\bsteppers?\b/, "robotics-automation"],
  [/\bbatter|\bsolar\b|\bcharg|\bcharger|power supply|\bpsu\b|\bbuck\b|\bboost\b|regulator|transformer|\bfuses?\b|\bfuse\b|\badapters?\b|dc[\s-]?dc|ac[\s-]?dc|\bups\b|inverter|\bbms\b|thermostat|peltier/, "power-energy"],
  [/\blora\b|\bgsm\b|\bgps\b|bluetooth|\bwi[\s-]?fi\b|\bnrf\b|antenna|xbee|zigbee|\bnfc\b|\brfid\b|esp32|esp8266|ethernet|802\.11|\bwireless\b|\biot\b|\bsigfox\b|\bnb-?iot\b/, "wireless-iot"],
  [/\bspeakers?\b|amplifier|\boled\b|\btft\b|\blcd\b|\bdisplays?\b|e-?paper|neopixel|ws2812|addressable|microphone|\bwoofer\b|headphones?\b|\bmp3\b|\bbuzzers?\b|\bbuzzer\b|\brgb\b|\baudio\b/, "audio-display"],
  [/\bsensors?\b|thermocouple|photoresist|accelerometer|gyroscope|magnetometer|\bimu\b|ultrasonic|\bpir\b|humidity|\bthermistors?\b|hall effect|load cell|\bmoisture\b|\btilt\b|\bproximity\b|\bpressure\b|\bgas\b|\bencoder\b|\bldr\b/, "sensors"],
  [/bread[\s-]?boards?|jumper|dupont|proto[\s-]?boards?|zero pcb|copper clad|perfboard|stripboard|circuit board|\bpcb\b|solderless/, "prototyping"],
  [/\brelays?\b|\bswitches?\b|keypad|connectors?\b|\bjacks?\b|\bsockets?\b|terminal block|push[\s-]?buttons?\b|\btact\b|\bheaders?\b|\bssr\b|pushbutton|\bplugs?\b|\bcontactor\b/, "switches-connectors"],
  [/development board|dev[\s-]?board|dev[\s-]?kit|development kit|\barduino\b|raspberry|breakout|\bshields?\b|\bhat\b|evaluation board|demo board|logic analyzer|\bmodules?\b|\bmodule\b|\bboard\b/, "modules-boards"],
  [/\bics?\b|integrated circuit|microcontroller|\bmcu\b|transistors?\b|mosfet|\bdiodes?\b|op[\s-]?amps?\b|comparator|optocoupler|74[\s-]?hc|\bcmos\b|\beeprom\b|\badc\b|\bdac\b|rectifier|triac|thyristor|darlington|\bcrystals?\b|oscillator|\bmemory\b|shift register/, "semiconductors"],
  [/\bstarter\b|\bsteam\b|\bstem\b|education|learning kit|project kits?\b/, "starter-kits"],
  [/multimeter|soldering|\bsolder\b|screwdriver|\bpliers?\b|wire stripper|\btools?\b|toolkit|\btester\b|oscilloscope|programmer|hot air|magnif|measuring instrument|\bmeters?\b|\btweezers?\b|glue gun/, "tools-workshop"],
  [/\benclosure|\bcasings?\b|\bmagnet\b|\bbrackets?\b|heat[\s-]?sink|\bhardware\b|mounting|\bties?\b|\bsleeves?\b|\bscrews?\b|\bbolts?\b/, "enclosures-hardware"],
  [/\bcables?\b|\bwires?\b|valve|solenoid|\bpumps?\b|\bfans?\b|wiring|\bwire\b|\bcable\b/, "electrical"],
  [/\bresistors?\b|\bcapacitors?\b|\binductors?\b|\bleds?\b|\bled\b|potentiometer|\btrimmers?\b|\bcoils?\b|\bcapacitor\b|\bresistor\b/, "electronics-components"],
  [/\bkits?\b/, "starter-kits"],
]

function assignCategory(n: Normalized): { slug: string; method: Method } {
  const map = MAPS[n.source]
  for (let i = n.categoryPath.length - 1; i >= 0; i--) {
    const key = n.categoryPath[i].toLowerCase().trim()
    const hit = map[key]
    if (hit) return { slug: hit, method: "explicit" }
  }
  const hay = `${n.categoryPath.join(" ")} ${n.name}`.toLowerCase()
  for (const [re, slug] of KEYWORD_RULES) {
    if (re.test(hay)) return { slug, method: "keyword" }
  }
  return { slug: "electronics-components", method: "fallback" }
}

/* ================================================================== */
/* Stage 5 — specifications                                            */
/* ================================================================== */

const SKIP_LABELS = new Set([
  "features",
  "feature",
  "specification",
  "specifications",
  "description",
  "descriptions",
  "package included",
  "package includes",
  "in the box",
  "note",
  "notes",
  "overview",
  "product overview",
  "general",
  "parameters",
  "parameter",
  "attributes",
  "details",
  "click here",
  "datasheet",
  "link",
  "image",
  "images",
  "picture",
  "pictures",
  "video",
  "reference",
  "references",
  "faq",
  "warranty",
  "shipping",
  "returns",
  "payment",
  "related products",
  "you may also like",
])

function parseColonPairs(text: string): Pair[] {
  const pairs: Pair[] = []
  for (const line of text.split("\n")) {
    const re = /(?<![\w.-])([A-Za-z][A-Za-z0-9 /&%().,+°Ω±×'’-]{0,47})\s*[:：]\s*/g
    const marks: { label: string; vs: number; ls: number }[] = []
    let m: RegExpExecArray | null
    while ((m = re.exec(line))) {
      const label = collapse(m[1])
      if (label.length >= 2)
        marks.push({ label, vs: m.index + m[0].length, ls: m.index })
    }
    for (let i = 0; i < marks.length; i++) {
      const end = i + 1 < marks.length ? marks[i + 1].ls : line.length
      let value = collapse(line.slice(marks[i].vs, end))
      if (!value) continue
      if (value.length > 120) {
        const sent = value.match(/^.+?[.!?](?=\s|$)/)
        value = collapse(sent ? sent[0] : wordCap(value, 120))
      }
      if (value.split(" ").length > 16) continue
      const label = marks[i].label
      if (SKIP_LABELS.has(label.toLowerCase())) continue
      if (value.length > 160) value = wordCap(value, 160)
      pairs.push({ label, material: value })
    }
  }
  return pairs
}

function parsePipePairs(text: string): Pair[] {
  if ((text.match(/\|/g) || []).length < 4) return []
  const i0 = text.indexOf("|")
  const i1 = text.lastIndexOf("|")
  if (i1 <= i0) return []
  const cells = text.slice(i0, i1 + 1).split("|")
  const pairs: Pair[] = []
  for (let i = 0; i + 1 < cells.length; i += 2) {
    const label = collapse(cells[i])
    const material = collapse(cells[i + 1])
    if (!label || !material) continue
    if (SKIP_LABELS.has(label.toLowerCase())) continue
    if (label.length > 48 || material.length > 160) continue
    if (!/[a-z]/i.test(label)) continue
    pairs.push({ label, material })
  }
  return pairs
}

const PACKED_LABELS = [
  "manufacturer part no",
  "frequency tolerance",
  "load capacitance",
  "oscilation mode",
  "maximum temperature",
  "resistor type",
  "package / case",
  "power (watts)",
  "pin spacing",
  "body diameter",
  "certification",
  "resistance",
  "capacitance",
  "voltage-rated",
  "dimensions",
  "dimension",
  "resistant",
  "tolerance",
  "material",
  "manufacturer",
  "capacity",
  "frequency",
  "voltage",
  "current",
  "package",
  "brand",
  "weight",
  "color",
  "model",
  "pitch",
  "rohs",
  "case",
  "size",
  "type",
]

function parsePackedLexicon(text: string): Pair[] {
  const stripped = text.replace(/^\s*specifications/i, "")
  const lower = stripped.toLowerCase()
  const found: { s: number; e: number; label: string }[] = []
  for (const lbl of PACKED_LABELS) {
    let idx = 0
    while ((idx = lower.indexOf(lbl, idx)) !== -1) {
      const end = idx + lbl.length
      const before = idx > 0 ? lower[idx - 1] : " "
      const after = end < lower.length ? lower[end] : " "
      if (!/[a-z0-9]/.test(before) && !/[a-z0-9]/.test(after)) {
        if (!found.some((f) => idx < f.e && end > f.s))
          found.push({ s: idx, e: end, label: lbl })
      }
      idx = end
    }
  }
  found.sort((a, b) => a.s - b.s)
  const pairs: Pair[] = []
  for (let i = 0; i < found.length; i++) {
    const value = collapse(
      stripped.slice(found[i].e, i + 1 < found.length ? found[i + 1].s : undefined)
    )
    if (!value || value.split(" ").length > 14) continue
    if (value.length > 100) continue
    const label = found[i].label
    if (SKIP_LABELS.has(label)) continue
    pairs.push({
      label: label.replace(/\b\w/g, (c) => c.toUpperCase()),
      material: value,
    })
  }
  return pairs
}

const FACT_RULES: { label: string; re: RegExp }[] = [
  { label: "Capacity", re: /\b\d+(?:\.\d+)?\s*(?:mAh|Ah|Wh)\b/i },
  { label: "Voltage", re: /\b\d+(?:\.\d+)?\s*(?:VDC|V\s?DC|V)\b/ },
  { label: "Current", re: /\b\d+(?:\.\d+)?\s*(?:mA|A)\b/ },
  { label: "Resistance", re: /\b\d+(?:\.\d+)?\s*(?:k|m|K|M|Meg|meg)?\s*(?:Ω|ohms?|OHM)\b/i },
  { label: "Capacitance", re: /\b\d+(?:\.\d+)?\s*(?:p|n|u|µ|μ|m)F\b/i },
  { label: "Frequency", re: /\b\d+(?:\.\d+)?\s*(?:GHz|MHz|kHz|Hz)\b/ },
  { label: "Power", re: /\b\d+(?:\.\d+)?\s*(?:mW|W|kW)\b/ },
  { label: "Tolerance", re: /(?:±|\+-)?\s*\d+(?:\.\d+)?%/ },
  {
    label: "Package",
    re: /\b(?:SOT-?\d+[A-Z]?|TO-?\d+\w*|DIP-?\d+|SOP-?\d+|SOIC-?\d+|QFN-?\d*|DFN-?\d*|0805|0603|0402|1206|1210|DO-?\d+\w*|HC-?\d+\S*|NEMA\s?\d+)\b/i,
  },
  {
    label: "Dimensions",
    re: /\b\d+(?:\.\d+)?\s*[x×*]\s*\d+(?:\.\d+)?(?:\s*[x×*]\s*\d+(?:\.\d+)?)?\s*mm\b/i,
  },
  { label: "Size", re: /\b\d+(?:\.\d+)?\s*mm\b/ },
]

function addFacts(
  text: string,
  specs: Map<string, DiySeedSpec>,
  limit = 8
): void {
  let added = 0
  for (const rule of FACT_RULES) {
    if (specs.size >= limit) return
    const key = rule.label.toLowerCase()
    if (specs.has(key)) continue
    const m = text.match(rule.re)
    if (!m) continue
    specs.set(key, { label: rule.label, material: collapse(m[0]) })
    added++
  }
  return void added
}

function buildSpecs(
  draft: Draft,
  categorySlug: string
): { specs: DiySeedSpec[]; realSpec: boolean } {
  const specs = new Map<string, DiySeedSpec>()

  if (draft.packN > 0) {
    specs.set("pack size", {
      label: "Pack size",
      material: `${draft.packN} pieces`,
      pieces: draft.packN,
    })
  }

  const text = draft.description
  const colon = parseColonPairs(text)
  const pipe = colon.length === 0 ? parsePipePairs(text) : []
  const packed =
    draft.raw.source === "nerokas" && colon.length === 0 && pipe.length === 0
      ? parsePackedLexicon(text)
      : []

  for (const pair of [...colon, ...pipe, ...packed]) {
    const key = pair.label.toLowerCase()
    if (specs.has(key) || SKIP_LABELS.has(key)) continue
    specs.set(key, { label: pair.label, material: pair.material })
    if (specs.size >= 12) break
  }

  if (specs.size < 4) addFacts(draft.name, specs)
  if (specs.size < 3) addFacts(draft.description.slice(0, 800), specs)

  let realSpec = specs.size > 0
  if (specs.size === 0) {
    specs.set("product category", {
      label: "Product category",
      material: TARGET_DISPLAY[categorySlug] ?? "Electronics Components",
    })
    realSpec = false
  }

  return { specs: [...specs.values()].slice(0, 12), realSpec }
}

/* ================================================================== */
/* Pipeline                                                            */
/* ================================================================== */

async function main() {
  const raws = await loadAll()
  const perSourceRaw: Record<string, number> = {}
  for (const r of raws) perSourceRaw[r.source] = (perSourceRaw[r.source] ?? 0) + 1

  const boiler = new Map<Source, Set<string>>()
  for (const src of SOURCES)
    boiler.set(src, findBoilerplate(raws.filter((r) => r.source === src)))

  const stats = {
    noName: 0,
    noSlug: 0,
    boilerDiscarded: 0,
    truncations: [] as string[],
  }

  const drafts: Draft[] = []
  for (const r of raws) {
    const d = hydrate(r, boiler.get(r.source)!, stats)
    if (d) drafts.push(d)
  }

  const curatedSlugs = new Set(diyProducts.map((p) => p.slug))
  const normName = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "")
  const curatedNormNames = new Set(diyProducts.map((p) => normName(p.name)))
  const curatedWins: string[] = []
  const afterCurated: Draft[] = []
  for (const d of drafts) {
    const cleanedName = collapse(decodeEntities(d.raw.name))
    if (curatedSlugs.has(d.slug) || curatedNormNames.has(normName(cleanedName))) {
      curatedWins.push(
        `- \`${d.slug}\` — ${SOURCE_LABEL[d.raw.source]}#${d.raw.sourceId} (${d.name})${
          curatedSlugs.has(d.slug) ? "" : " [name match]"
        }`
      )
      continue
    }
    afterCurated.push(d)
  }

  const bySlug = new Map<string, Draft[]>()
  for (const d of afterCurated) {
    const list = bySlug.get(d.slug)
    if (list) list.push(d)
    else bySlug.set(d.slug, [d])
  }

  const dedupLog: string[] = []
  const winners: Draft[] = []
  for (const [slug, group] of bySlug) {
    group.sort(
      (a, b) =>
        SOURCE_PRIORITY[a.raw.source] - SOURCE_PRIORITY[b.raw.source] ||
        a.raw.index - b.raw.index
    )
    winners.push(group[0])
    for (const loser of group.slice(1)) {
      dedupLog.push(
        `- \`${slug}\`: dropped ${SOURCE_LABEL[loser.raw.source]}#${loser.raw.sourceId} kept ${SOURCE_LABEL[group[0].raw.source]}#${group[0].raw.sourceId}`
      )
    }
  }

  const resolved: Resolved[] = []
  const methodCounts: Record<Method, number> = { explicit: 0, keyword: 0, fallback: 0 }
  const methodPerSource: Record<string, Record<Method, number>> = {}
  for (const src of SOURCES)
    methodPerSource[src] = { explicit: 0, keyword: 0, fallback: 0 }
  const fallbackLog: string[] = []
  const specStats: Record<string, { rows: number; real: number }> = {}
  const availabilityCounts: Record<Availability, number> = { in: 0, out: 0, unknown: 0 }
  let packCount = 0
  const packPerSource: Record<string, number> = {}

  for (const d of winners) {
    const { slug, method } = assignCategory(d.raw)
    const { specs, realSpec } = buildSpecs(d, slug)
    resolved.push({ draft: d, categorySlug: slug, method, specs, realSpec })

    methodCounts[method]++
    methodPerSource[d.raw.source][method]++
    if (method === "fallback")
      fallbackLog.push(
        `- \`${d.slug}\` — ${SOURCE_LABEL[d.raw.source]} | path: ${d.raw.categoryPath.join(" / ") || "(none)"} | ${d.name}`
      )

    specStats[d.raw.source] ??= { rows: 0, real: 0 }
    specStats[d.raw.source].rows++
    if (realSpec) specStats[d.raw.source].real++

    availabilityCounts[d.raw.availability]++
    if (d.packN > 0) {
      packCount++
      packPerSource[d.raw.source] = (packPerSource[d.raw.source] ?? 0) + 1
    }
  }

  const curatedCountByCat = new Map<string, number>()
  for (const p of diyProducts)
    curatedCountByCat.set(p.categorySlug, (curatedCountByCat.get(p.categorySlug) ?? 0) + 1)

  const rowsByCat = new Map<string, Resolved[]>()
  for (const r of resolved) {
    const list = rowsByCat.get(r.categorySlug)
    if (list) list.push(r)
    else rowsByCat.set(r.categorySlug, [r])
  }

  const rows: ScrapedRow[] = []
  const catStats: {
    slug: string
    counts: Record<string, number>
    methods: Record<Method, number>
    total: number
  }[] = []

  for (const t of TARGETS) {
    const list = rowsByCat.get(t.slug) ?? []
    list.sort((a, b) => a.draft.name.localeCompare(b.draft.name))
    const base = curatedCountByCat.get(t.slug) ?? 0
    const counts: Record<string, number> = {}
    const methods: Record<Method, number> = { explicit: 0, keyword: 0, fallback: 0 }
    list.forEach((r, i) => {
      counts[r.draft.raw.source] = (counts[r.draft.raw.source] ?? 0) + 1
      methods[r.method]++
      rows.push({
        categorySlug: t.slug,
        name: r.draft.name,
        slug: r.draft.slug,
        shortDesc: r.draft.shortDesc,
        description: r.draft.description,
        unit: r.draft.packN > 0 ? `Pack of ${r.draft.packN}` : "Each",
        price: r.draft.raw.priceCents / 100,
        specifications: r.specs,
        images: [{ url: `/seed/${r.draft.slug}.jpg`, alt: r.draft.name }],
        isFeatured: false,
        sortOrder: base + i + 1,
        seoTitle: r.draft.name,
        seoDesc: `${r.draft.shortDesc} Add it to your quote on WhatsApp.`,
        source: r.draft.raw.source,
        sourceId: r.draft.raw.sourceId,
        sourceUrl: r.draft.raw.sourceUrl,
        sourcePriceCents: r.draft.raw.priceCents,
        sourceCategoryPath: r.draft.raw.categoryPath,
        imageUrls: r.draft.raw.imageUrls,
        imageQuery: r.draft.imageQuery,
        availability: r.draft.raw.availability,
        stockQty: STOCK_QTY,
        categoryMethod: r.method,
      })
    })
    catStats.push({ slug: t.slug, counts, methods, total: list.length })
  }

  const postRule = rows.map((r) => applyPriceRule(r.sourcePriceCents))
  const zeroCount = postRule.filter((c) => c === 0).length
  const over500 = postRule.filter((c) => c > 50000).length
  const under500 = postRule.filter((c) => c > 0 && c <= 50000).length
  const priced = postRule.filter((c) => c > 0)
  const minPost = priced.length ? Math.min(...priced) : 0
  const maxPost = priced.length ? Math.max(...priced) : 0

  const labelCounts = new Map<string, number>()
  for (const r of resolved)
    for (const s of r.specs)
      labelCounts.set(s.label, (labelCounts.get(s.label) ?? 0) + 1)
  const topLabels = [...labelCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 15)

  const finalCount = rows.length
  const dedupRemoved = dedupLog.length

  const report: string[] = []
  report.push("# DIY scraped catalog conversion report")
  report.push("")
  report.push(`Generated: ${new Date().toISOString()}`)
  report.push("Converter: `src/convert-scraped.ts`")
  report.push("")
  report.push("## Pipeline")
  report.push("")
  report.push("| Stage | Count |")
  report.push("| --- | --- |")
  report.push(
    `| Raw rows | ${raws.length} (PE ${perSourceRaw.pixelelectric ?? 0} · NR ${perSourceRaw.nerokas ?? 0} · KT ${perSourceRaw.ktechnics ?? 0} · UT ${perSourceRaw.universaltech ?? 0}) |`
  )
  report.push(`| Skipped (empty title) | ${stats.noName} |`)
  report.push(`| Skipped (empty slug) | ${stats.noSlug} |`)
  report.push(`| Curated overlaps removed | ${curatedWins.length} |`)
  report.push(`| Slug duplicates removed | ${dedupRemoved} |`)
  report.push(`| **Final rows** | **${finalCount}** |`)
  report.push("")
  report.push("## Categories")
  report.push("")
  report.push(
    "| Category | PE | NR | KT | UT | Total | Explicit | Keyword | Fallback |"
  )
  report.push("| --- | --- | --- | --- | --- | --- | --- | --- | --- |")
  for (const c of catStats) {
    report.push(
      `| ${c.slug} | ${c.counts.pixelelectric ?? 0} | ${c.counts.nerokas ?? 0} | ${c.counts.ktechnics ?? 0} | ${c.counts.universaltech ?? 0} | ${c.total} | ${c.methods.explicit} | ${c.methods.keyword} | ${c.methods.fallback} |`
    )
  }
  report.push("")
  report.push(
    `Totals by method: explicit ${methodCounts.explicit} · keyword ${methodCounts.keyword} · fallback ${methodCounts.fallback}`
  )
  report.push("")
  report.push("### Method by source")
  report.push("")
  report.push("| Source | Explicit | Keyword | Fallback |")
  report.push("| --- | --- | --- | --- |")
  for (const src of SOURCES) {
    const m = methodPerSource[src]
    report.push(
      `| ${SOURCE_LABEL[src]} | ${m.explicit} | ${m.keyword} | ${m.fallback} |`
    )
  }
  report.push("")
  report.push(`## Curated overlaps removed (${curatedWins.length})`)
  report.push("")
  report.push(...(curatedWins.length ? curatedWins : ["- none"]))
  report.push("")
  report.push(`## Slug duplicates removed (${dedupRemoved})`)
  report.push("")
  report.push(...(dedupLog.length ? dedupLog : ["- none"]))
  report.push("")
  report.push(
    `## Name truncations over 80 chars (${stats.truncations.length})`
  )
  report.push("")
  report.push(
    stats.truncations.length
      ? stats.truncations.map((s) => `- \`${s}\``).join("\n")
      : "- none"
  )
  report.push("")
  report.push(
    `## Fallback category assignments (${methodCounts.fallback})`
  )
  report.push("")
  report.push(
    fallbackLog.length ? fallbackLog.join("\n") : "- none (every row matched an explicit map or keyword rule)"
  )
  report.push("")
  report.push(
    `## Boilerplate shortDesc discarded (${stats.boilerDiscarded} rows, per-source frequency ≥ 5)`
  )
  report.push("")
  report.push(`## Pack detection (${packCount})`)
  report.push("")
  report.push(
    `PE ${packPerSource.pixelelectric ?? 0} · NR ${packPerSource.nerokas ?? 0} · KT ${packPerSource.ktechnics ?? 0} · UT ${packPerSource.universaltech ?? 0}`
  )
  report.push("")
  report.push("## Specs")
  report.push("")
  report.push("| Source | Rows | Real specs | Fallback only | Real % |")
  report.push("| --- | --- | --- | --- | --- |")
  let specRows = 0
  let specReal = 0
  for (const src of SOURCES) {
    const s = specStats[src] ?? { rows: 0, real: 0 }
    specRows += s.rows
    specReal += s.real
    const pct = s.rows ? ((s.real / s.rows) * 100).toFixed(1) : "-"
    report.push(
      `| ${SOURCE_LABEL[src]} | ${s.rows} | ${s.real} | ${s.rows - s.real} | ${pct}% |`
    )
  }
  const overallPct = specRows ? ((specReal / specRows) * 100).toFixed(1) : "-"
  report.push(
    `| **all** | **${specRows}** | **${specReal}** | **${specRows - specReal}** | **${overallPct}%** |`
  )
  report.push("")
  report.push("Top spec labels:")
  report.push("")
  for (const [label, count] of topLabels)
    report.push(`- ${label}: ${count}`)
  report.push("")
  report.push("## Price preview (rule applied for preview only — stored prices are pre-rule)")
  report.push("")
  report.push("Rule: > KSh 500 → ×1.30, else ×1.50, rounded cents.")
  report.push("")
  report.push("| Bucket (post-rule) | Count |")
  report.push("| --- | --- |")
  report.push(`| Zero | ${zeroCount} |`)
  report.push(`| ≤ KSh 500 | ${under500} |`)
  report.push(`| > KSh 500 | ${over500} |`)
  report.push("")
  report.push(
    `Post-rule range: KSh ${(minPost / 100).toLocaleString("en-KE", { minimumFractionDigits: 2 })} – KSh ${(maxPost / 100).toLocaleString("en-KE", { minimumFractionDigits: 2 })}`
  )
  report.push("")
  report.push("## Availability")
  report.push("")
  report.push(
    `In stock ${availabilityCounts.in} · Out of stock ${availabilityCounts.out} · Unknown ${availabilityCounts.unknown}`
  )
  report.push("")
  report.push("## Outputs")
  report.push("")
  report.push(
    `- \`data/seed-scraped.json\` — ${finalCount} rows, \`stockQty: ${STOCK_QTY}\` on every row`
  )
  report.push("- Prices in the JSON are pre-rule KSh; `sourcePriceCents` keeps the raw cents.")
  report.push("")

  await fs.writeFile(OUT_JSON, `${JSON.stringify(rows)}\n`, "utf8")
  await fs.writeFile(OUT_REPORT, report.join("\n"), "utf8")

  console.log("convert-scraped complete")
  console.log(`  raw:          ${raws.length}`)
  console.log(`  curated wins: ${curatedWins.length}`)
  console.log(`  deduped:      ${dedupRemoved}`)
  console.log(`  final rows:   ${finalCount}`)
  console.log(
    `  methods:      explicit ${methodCounts.explicit} · keyword ${methodCounts.keyword} · fallback ${methodCounts.fallback}`
  )
  console.log(`  truncations:  ${stats.truncations.length}`)
  console.log(`  packs:        ${packCount}`)
  console.log(
    `  specs real:   ${specReal}/${specRows} (${overallPct}%)`
  )
  console.log(
    `  price prev:   zero ${zeroCount} · ≤500 ${under500} · >500 ${over500}`
  )
  console.log(`  wrote:        ${OUT_JSON}`)
  console.log(`  report:       ${OUT_REPORT}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
