import { prisma } from './db'
import { tokenizeQuery } from './search'
import {
  CATALOG_PAGE_SIZE,
  type CatalogPageResult,
  type CatalogSort,
} from './catalog'

export type ProductWithCategory = {
  id: string
  categoryId: string
  name: string
  slug: string
  shortDesc: string
  description: string | null
  unit: string | null
  specifications: any
  priceCents: number
  images: any
  category: {
    id: string
    name: string
    slug: string
  }
  seoTitle: string | null
  seoDesc: string | null
  oftenBoughtWith: string[]
}

export async function getFeaturedProducts() {
  return await prisma.diyProduct.findMany({
    where: { 
      isActive: true,
      isFeatured: true,
    },
    include: {
      category: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
    },
    orderBy: { sortOrder: 'asc' },
    take: 8,
  })
}

export async function getProductBySlug(slug: string): Promise<ProductWithCategory | null> {
  const product = await prisma.diyProduct.findUnique({
    where: { 
      slug,
      isActive: true,
    },
    include: {
      category: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
    },
  })

  return product
}

export async function getProductsByCategory(categorySlug: string, take?: number) {
  return await prisma.diyProduct.findMany({
    where: { 
      isActive: true,
      category: { slug: categorySlug },
    },
    include: {
      category: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
    },
    orderBy: { sortOrder: 'asc' },
    ...(take ? { take } : {}),
  })
}

/**
 * Single source of truth for the storefront catalog pages and the public
 * `/api/products` route: one page of active products plus the full-set
 * total, ordered stably (`id` tiebreak) so consecutive pages never
 * overlap or skip rows.
 *
 * `q` mirrors `searchProducts`: AND-tokens first, OR-tokens when the
 * AND pass matches nothing, so paging stays deterministic per query.
 */
export async function getCatalogPage({
  category,
  q,
  sort = 'popular',
  page = 1,
  pageSize = CATALOG_PAGE_SIZE,
}: {
  category?: string
  q?: string
  sort?: CatalogSort
  page?: number
  pageSize?: number
}): Promise<CatalogPageResult<ProductWithCategory>> {
  const size = Math.min(Math.max(Math.floor(pageSize), 1), CATALOG_PAGE_SIZE)
  const current = Math.max(1, Math.floor(page))
  const skip = (current - 1) * size
  const categorySlug = category?.trim() || undefined
  const query = q?.trim() ?? ''

  const include = {
    category: {
      select: {
        id: true,
        name: true,
        slug: true,
      },
    },
  }
  const orderBy =
    sort === 'price-asc'
      ? [{ priceCents: 'asc' as const }, { id: 'asc' as const }]
      : sort === 'price-desc'
        ? [{ priceCents: 'desc' as const }, { id: 'asc' as const }]
        : sort === 'name'
          ? [{ name: 'asc' as const }, { id: 'asc' as const }]
          : [{ sortOrder: 'asc' as const }, { id: 'asc' as const }]
  const baseWhere = {
    isActive: true,
    ...(categorySlug ? { category: { slug: categorySlug } } : {}),
  }

  const tokens = query ? tokenizeQuery(query) : []
  if (query && tokens.length === 0) {
    return { items: [], page: current, pageSize: size, total: 0, hasMore: false }
  }

  if (tokens.length === 0) {
    // Sequential reads, deliberately not in $transaction: a public
    // catalog read must not need a dedicated pooled connection (the
    // transaction API timed out — P2028 — while the pool was busy).
    const items = await prisma.diyProduct.findMany({
      where: baseWhere,
      include,
      orderBy,
      skip,
      take: size,
    })
    const total = await prisma.diyProduct.count({ where: baseWhere })
    return { items, page: current, pageSize: size, total, hasMore: skip + items.length < total }
  }

  const { all, any } = productTokenWhere(tokens)
  const andWhere = { ...baseWhere, ...all }
  const orWhere = { ...baseWhere, ...any }

  // AND pass first; fall back to the OR pass (mirrors searchProducts) so
  // paging stays deterministic per query.
  const andTotal = await prisma.diyProduct.count({ where: andWhere })
  if (andTotal > 0) {
    const items = await prisma.diyProduct.findMany({
      where: andWhere,
      include,
      orderBy,
      skip,
      take: size,
    })
    return { items, page: current, pageSize: size, total: andTotal, hasMore: skip + items.length < andTotal }
  }

  const orTotal = await prisma.diyProduct.count({ where: orWhere })
  const items = await prisma.diyProduct.findMany({
    where: orWhere,
    include,
    orderBy,
    skip,
    take: size,
  })
  return { items, page: current, pageSize: size, total: orTotal, hasMore: skip + items.length < orTotal }
}

export type CategoryList = {
  id: string
  name: string
  slug: string
  description: string | null
  sortOrder: number
  isActive: boolean
}

export async function getAllCategories(): Promise<CategoryList[]> {
  return await prisma.diyCategory.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: 'asc' },
  })
}

export async function getCategoryCounts(): Promise<Record<string, number>> {
  const rows = await prisma.diyProduct.findMany({
    where: { isActive: true },
    select: { category: { select: { slug: true } } },
  })

  return rows.reduce<Record<string, number>>((counts, row) => {
    counts[row.category.slug] = (counts[row.category.slug] ?? 0) + 1
    return counts
  }, {})
}

export async function getCategoryBySlug(slug: string) {
  return await prisma.diyCategory.findUnique({
    where: { 
      slug,
      isActive: true,
    },
  })
}

/** Minimal id+name list for admin pickers ("Often bought with", etc.). */
export async function getProductPickerOptions() {
  return prisma.diyProduct.findMany({
    select: { id: true, name: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  })
}

export async function getRelatedProducts(categoryId: string, excludeId: string) {
  return await prisma.diyProduct.findMany({
    where: { 
      isActive: true,
      categoryId,
      id: { not: excludeId },
    },
    include: {
      category: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
    },
    orderBy: { sortOrder: 'asc' },
    take: 12,
  })
}

const OFTEN_BOUGHT_LIMIT = 8
const OFTEN_BOUGHT_ORDER_SCAN = 500

/**
 * "Often bought with": admin-picked ids first, then real co-occurrence from
 * submitted quote orders (`diy_quote_orders.items` — products appearing in the
 * same quote as this one). Returns [] when there is no signal so the section
 * can be hidden; the same-category "Recommended" section covers that case.
 */
export async function getOftenBoughtWith(product: {
  id: string
  oftenBoughtWith?: string[]
}): Promise<ProductWithCategory[]> {
  const orderedIds: string[] = []
  const seen = new Set<string>([product.id])
  for (const raw of product.oftenBoughtWith ?? []) {
    if (typeof raw !== "string" || !raw || seen.has(raw)) continue
    seen.add(raw)
    orderedIds.push(raw)
  }

  const orders = await prisma.diyQuoteOrder.findMany({
    orderBy: { createdAt: "desc" },
    take: OFTEN_BOUGHT_ORDER_SCAN,
    select: { items: true },
  })

  const scores = new Map<string, number>()
  for (const order of orders) {
    if (!Array.isArray(order.items)) continue
    const inOrder = new Set<string>()
    for (const entry of order.items) {
      const pid = (entry as { productId?: unknown } | null)?.productId
      if (typeof pid === "string" && pid) inOrder.add(pid)
    }
    if (!inOrder.has(product.id)) continue
    for (const pid of inOrder) {
      if (seen.has(pid)) continue
      scores.set(pid, (scores.get(pid) ?? 0) + 1)
    }
  }

  const wanted = [
    ...orderedIds,
    ...[...scores.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([id]) => id),
  ].slice(0, OFTEN_BOUGHT_LIMIT)

  if (wanted.length === 0) return []

  const rows = await prisma.diyProduct.findMany({
    where: { id: { in: wanted }, isActive: true },
    include: {
      category: {
        select: { id: true, name: true, slug: true },
      },
    },
  })
  const byId = new Map(rows.map((row) => [row.id, row]))
  return wanted
    .map((id) => byId.get(id))
    .filter((row): row is NonNullable<typeof row> => Boolean(row))
}

function productTokenWhere(tokens: string[][]) {
  const perToken = tokens.map((variants) => ({
    OR: variants.flatMap((v) => [
      { name: { contains: v, mode: 'insensitive' as const } },
      { shortDesc: { contains: v, mode: 'insensitive' as const } },
      { description: { contains: v, mode: 'insensitive' as const } },
      { category: { name: { contains: v, mode: 'insensitive' as const } } },
      { category: { slug: { contains: v, mode: 'insensitive' as const } } },
    ]),
  }))
  return {
    all: { AND: perToken },
    any: { OR: perToken },
  }
}

export async function searchProducts(q: string, take = 10) {
  const tokens = tokenizeQuery(q)
  if (tokens.length === 0) return []
  const where = productTokenWhere(tokens)
  const include = {
    category: {
      select: {
        id: true,
        name: true,
        slug: true,
      },
    },
  }
  const exact = await prisma.diyProduct.findMany({
    where: { isActive: true, ...where.all },
    include,
    orderBy: { sortOrder: 'asc' },
    take,
  })
  if (exact.length > 0) return exact
  return await prisma.diyProduct.findMany({
    where: { isActive: true, ...where.any },
    include,
    orderBy: { sortOrder: 'asc' },
    take,
  })
}

export async function searchCategories(q: string, take = 5): Promise<CategoryList[]> {
  const tokens = tokenizeQuery(q)
  if (tokens.length === 0) return []
  const perToken = tokens.map((variants) => ({
    OR: variants.flatMap((v) => [
      { name: { contains: v, mode: 'insensitive' as const } },
      { description: { contains: v, mode: 'insensitive' as const } },
      { slug: { contains: v, mode: 'insensitive' as const } },
    ]),
  }))
  const exact = await prisma.diyCategory.findMany({
    where: { isActive: true, AND: perToken },
    orderBy: { sortOrder: 'asc' },
    take,
  })
  if (exact.length > 0) return exact
  return await prisma.diyCategory.findMany({
    where: { isActive: true, OR: perToken },
    orderBy: { sortOrder: 'asc' },
    take,
  })
}
