/**
 * OpenAI Commerce (ChatGPT Business) product-feed mapper.
 *
 * Spec: https://developers.openai.com/commerce/specs/file-upload/products
 * Shared by /feed/products.jsonl (hosted URL delivery) and /feed/products.csv
 * (manual upload). Pure functions only — no I/O, no DB access.
 *
 * Rules:
 * - Nine required fields + target_countries/store_country, always populated.
 * - Optional fields are omitted when unknown (never placeholder strings).
 * - Only products with priceCents > 0 reach this mapper (route filters).
 * - Nothing is fabricated: brand falls back to the store name, stock is
 *   never guessed (null → "unknown").
 */

import { absoluteUrl, siteMeta } from "./seo"
import { parseProductImages } from "./product-input"

/** ISO 3166-1 alpha-2. OpenAI's standard upload currently targets US/CA/MX; KE is an onboarding question. */
export const FEED_STORE_COUNTRY = "KE"

/** Spec guidance: description aims for at most 5,000 characters. */
const MAX_DESCRIPTION = 5000

/** Cap extra images per row; spec allows a list, more adds no discovery value. */
const MAX_ADDITIONAL_IMAGES = 10

export type FeedAvailability = "in_stock" | "out_of_stock" | "unknown"

export interface FeedSourceProduct {
  slug: string
  name: string
  brand: string | null
  shortDesc: string
  description: string | null
  priceCents: number
  stockQty: number | null
  images: unknown
  category: { slug: string; name: string }
}

export interface FeedRow {
  item_id: string
  title: string
  description: string
  url: string
  brand: string
  seller_name: string
  image_url: string
  availability: FeedAvailability
  price: string
  product_category: string
  target_countries: string[]
  store_country: string
  additional_image_urls?: string[]
}

export const FEED_CSV_COLUMNS = [
  "item_id",
  "title",
  "description",
  "url",
  "brand",
  "seller_name",
  "image_url",
  "availability",
  "price",
  "product_category",
  "target_countries",
  "store_country",
  "additional_image_urls",
] as const

/** Truncate at a word boundary so a cut never leaves a partial word. */
function capWords(text: string, max: number): string {
  if (text.length <= max) return text
  const slice = text.slice(0, max + 1)
  const lastSpace = slice.lastIndexOf(" ")
  return (lastSpace > 0 ? text.slice(0, lastSpace) : text.slice(0, max)).trimEnd()
}

function absolutizeImage(url: string): string | null {
  const trimmed = url.trim()
  if (!trimmed) return null
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  if (trimmed.startsWith("/")) return absoluteUrl(trimmed)
  return null
}

export function feedAvailability(stockQty: number | null): FeedAvailability {
  if (stockQty == null) return "unknown"
  if (stockQty > 0) return "in_stock"
  return "out_of_stock"
}

export function feedPrice(priceCents: number): string {
  return `${(priceCents / 100).toFixed(2)} KES`
}

/**
 * Map one catalog product to a feed row.
 * Returns null when the row cannot satisfy required fields (no usable image).
 */
export function toFeedRow(product: FeedSourceProduct): FeedRow | null {
  const images = parseProductImages(product.images)
    .map((image) => absolutizeImage(image.url))
    .filter((url): url is string => url !== null)

  const [firstImage, ...rest] = images
  if (!firstImage) return null

  const sellerName = siteMeta().siteName
  const description = capWords(
    (product.description ?? "").trim() || product.shortDesc.trim(),
    MAX_DESCRIPTION,
  )

  const row: FeedRow = {
    item_id: product.slug,
    title: product.name,
    description,
    url: absoluteUrl(`/products/${product.category.slug}/${product.slug}`),
    brand: product.brand?.trim() || sellerName,
    seller_name: sellerName,
    image_url: firstImage,
    availability: feedAvailability(product.stockQty),
    price: feedPrice(product.priceCents),
    product_category: product.category.name,
    target_countries: [FEED_STORE_COUNTRY],
    store_country: FEED_STORE_COUNTRY,
  }

  const additional = rest.slice(0, MAX_ADDITIONAL_IMAGES)
  if (additional.length > 0) row.additional_image_urls = additional

  return row
}

/** One JSONL record per line, newline-terminated. */
export function buildJsonl(rows: FeedRow[]): string {
  return rows.map((row) => JSON.stringify(row)).join("\n") + (rows.length > 0 ? "\n" : "")
}

/** RFC 4180 CSV: quoted cells where needed, embedded quotes doubled. */
function csvCell(value: string): string {
  if (/[",\r\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`
  return value
}

function csvValue(row: FeedRow, column: (typeof FEED_CSV_COLUMNS)[number]): string {
  switch (column) {
    case "target_countries":
      // Arrays serialize as JSON in CSV cells (spec value conventions).
      return JSON.stringify(row.target_countries)
    case "additional_image_urls":
      return (row.additional_image_urls ?? []).join(",")
    default:
      return String(row[column as keyof FeedRow] ?? "")
  }
}

export function buildCsv(rows: FeedRow[]): string {
  const lines = [FEED_CSV_COLUMNS.join(",")]
  for (const row of rows) {
    lines.push(FEED_CSV_COLUMNS.map((column) => csvCell(csvValue(row, column))).join(","))
  }
  return lines.join("\r\n") + "\r\n"
}
