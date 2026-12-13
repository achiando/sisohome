"use server"

import { revalidatePath } from "next/cache"
import { prisma } from "@/lib/db"
import { requireAdmin } from "@/lib/admin"
import { invalidateProductSearchIndex } from "@/lib/search-index"
import type {
  ProductImageInput,
  ProductInput,
  ProductSaveResult,
} from "@/lib/product-input"
import { PRODUCT_UNITS } from "@/lib/product-input"
import type { SpecificationItem } from "@/lib/specifications"
import { SLUG_PATTERN, cleanText, sanitizeImages, slugify } from "@/lib/validate"

function sanitizeSpecifications(
  raw: unknown,
  fieldErrors: Record<string, string>,
): SpecificationItem[] {
  if (!Array.isArray(raw)) return []

  const items: SpecificationItem[] = []

  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue

    const item = entry as { label?: unknown; material?: unknown; pieces?: unknown }
    const label = cleanText(item.label)
    const material = cleanText(item.material)

    if (!label && !material) continue

    if (!label) {
      fieldErrors.specifications = "Every specification needs a label."
      continue
    }

    let pieces: number | null = null
    if (item.pieces !== null && item.pieces !== undefined && item.pieces !== "") {
      const parsed = Math.trunc(Number(item.pieces))
      if (Number.isFinite(parsed) && parsed > 0) {
        pieces = parsed
      } else {
        fieldErrors.specifications = "Pieces must be a whole number above zero."
        continue
      }
    }

    items.push({ label, material, pieces })
  }

  return items
}

interface ValidatedProduct {
  name: string
  slug: string
  categoryId: string
  shortDesc: string
  description: string | null
  unit: string | null
  priceCents: number
  stockQty: number | null
  sortOrder: number
  isFeatured: boolean
  isActive: boolean
  seoTitle: string | null
  seoDesc: string | null
  brand: string | null
  specifications: SpecificationItem[]
  images: ProductImageInput[]
  oftenBoughtWith: string[]
}

const OFTEN_BOUGHT_MAX = 12

async function sanitizeOftenBoughtWith(
  raw: unknown,
  fieldErrors: Record<string, string>,
  excludeId?: string,
): Promise<string[]> {
  if (!Array.isArray(raw)) return []

  const ids: string[] = []
  const seen = new Set<string>(excludeId ? [excludeId] : [])
  for (const entry of raw) {
    if (typeof entry !== "string") continue
    const id = entry.trim()
    if (!id || seen.has(id)) continue
    seen.add(id)
    ids.push(id)
    if (ids.length >= OFTEN_BOUGHT_MAX) break
  }
  if (ids.length === 0) return []

  const existing = await prisma.diyProduct.findMany({
    where: { id: { in: ids } },
    select: { id: true },
  })
  const validIds = new Set(existing.map((row) => row.id))
  const missing = ids.filter((id) => !validIds.has(id))
  if (missing.length > 0) {
    fieldErrors.oftenBoughtWith =
      "One or more selected products no longer exist. Re-pick them and save again."
    return []
  }
  return ids
}

async function validateProduct(
  input: ProductInput,
  editingId?: string,
): Promise<{ valid: ValidatedProduct } | { fieldErrors: Record<string, string> }> {
  const fieldErrors: Record<string, string> = {}

  const name = cleanText(input.name)
  const slugInput = cleanText(input.slug)
  const categoryId = cleanText(input.categoryId)
  const shortDesc = cleanText(input.shortDesc)
  const slug = slugInput || slugify(name)

  if (name.length < 3) {
    fieldErrors.name = "Enter a product name of at least 3 characters."
  }

  if (!slug) {
    fieldErrors.slug = "Enter a slug, or a product name to generate one from."
  } else if (!SLUG_PATTERN.test(slug)) {
    fieldErrors.slug = "Use lowercase letters, numbers and hyphens only."
  }

  if (!categoryId) {
    fieldErrors.categoryId = "Choose a category."
  } else {
    const category = await prisma.diyCategory.findUnique({
      where: { id: categoryId },
      select: { id: true },
    })
    if (!category) fieldErrors.categoryId = "That category does not exist."
  }

  if (!shortDesc) {
    fieldErrors.shortDesc = "Add a short description."
  }

  const unit = cleanText(input.unit)
  const isPackOfN = /^Pack of \d+$/.test(unit)
  if (
    unit &&
    !PRODUCT_UNITS.includes(unit as (typeof PRODUCT_UNITS)[number]) &&
    !isPackOfN
  ) {
    fieldErrors.unit = "Use a standard unit or 'Pack of N' (e.g. Pack of 100)."
  }
  if (isPackOfN && name && !name.includes(`(${unit})`)) {
    fieldErrors.name = `Pack-of-N products must include "(${unit})" in the name, e.g. "Self Drilling Screws (Pack of 50)".`
  }

  const rawPrice = cleanText(input.price)
  let priceCents = 0
  if (!rawPrice) {
    fieldErrors.price = "Enter a price."
  } else {
    const parsedPrice = Number(rawPrice)
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      fieldErrors.price = "Enter a valid price in KSh."
    } else {
      priceCents = Math.round(parsedPrice * 100)
    }
  }

  const parsedSortOrder = Number(input.sortOrder)
  const sortOrder = Number.isFinite(parsedSortOrder)
    ? Math.max(0, Math.trunc(parsedSortOrder))
    : 0

  const rawStock = cleanText(input.stockQty)
  let stockQty: number | null = null
  if (rawStock) {
    const parsedStock = Number(rawStock)
    if (!Number.isFinite(parsedStock) || parsedStock < 0) {
      fieldErrors.stockQty = "Enter a whole number of 0 or more, or leave blank."
    } else {
      stockQty = Math.trunc(parsedStock)
    }
  }

  const specifications = sanitizeSpecifications(input.specifications, fieldErrors)
  const images = sanitizeImages(input.images, fieldErrors)

  const brand = cleanText(input.brand)
  if (brand.length > 100) {
    fieldErrors.brand = "Keep the brand under 100 characters."
  }

  const oftenBoughtWith = await sanitizeOftenBoughtWith(
    input.oftenBoughtWith,
    fieldErrors,
    editingId,
  )

  if (Object.keys(fieldErrors).length > 0) return { fieldErrors }

  return {
    valid: {
      name,
      slug,
      categoryId,
      shortDesc,
      description: cleanText(input.description) || null,
      unit: unit || null,
      priceCents,
      stockQty,
      sortOrder,
      isFeatured: input.isFeatured === true,
      isActive: input.isActive !== false,
      seoTitle: cleanText(input.seoTitle) || null,
      seoDesc: cleanText(input.seoDesc) || null,
      brand: brand || null,
      specifications,
      images,
      oftenBoughtWith,
    },
  }
}

async function assertSlugAvailable(
  slug: string,
  editingId?: string,
): Promise<ProductSaveResult | null> {
  const existing = await prisma.diyProduct.findUnique({
    where: { slug },
    select: { id: true },
  })

  if (existing && existing.id !== editingId) {
    return { ok: false, fieldErrors: { slug: "This slug is already in use." } }
  }

  return null
}

export async function createProduct(input: ProductInput): Promise<ProductSaveResult> {
  await requireAdmin()

  const result = await validateProduct(input)
  if ("fieldErrors" in result) return { ok: false, fieldErrors: result.fieldErrors }

  const conflict = await assertSlugAvailable(result.valid.slug)
  if (conflict) return conflict

  await prisma.diyProduct.create({ data: { ...result.valid } })
  revalidatePath("/", "layout")
  invalidateProductSearchIndex()
  return { ok: true }
}

export async function updateProduct(
  id: string,
  input: ProductInput,
): Promise<ProductSaveResult> {
  await requireAdmin()

  const existing = await prisma.diyProduct.findUnique({
    where: { id },
    select: { id: true },
  })
  if (!existing) {
    return { ok: false, error: "That product no longer exists." }
  }

  const result = await validateProduct(input, id)
  if ("fieldErrors" in result) return { ok: false, fieldErrors: result.fieldErrors }

  const conflict = await assertSlugAvailable(result.valid.slug, id)
  if (conflict) return conflict

  await prisma.diyProduct.update({ where: { id }, data: { ...result.valid } })
  revalidatePath("/", "layout")
  invalidateProductSearchIndex()
  return { ok: true }
}

export async function deleteProduct(id: string): Promise<ProductSaveResult> {
  await requireAdmin()

  const existing = await prisma.diyProduct.findUnique({
    where: { id },
    select: { id: true },
  })
  if (!existing) {
    return { ok: false, error: "That product no longer exists." }
  }

  await prisma.diyProduct.delete({ where: { id } })
  revalidatePath("/", "layout")
  invalidateProductSearchIndex()
  return { ok: true }
}
