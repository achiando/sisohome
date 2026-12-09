/**
 * Catalog pagination shared by the server pages, the public
 * `/api/products` route and the client `ProductCatalog`.
 *
 * Keep this module free of server-only imports (prisma, fs, ...) —
 * it is bundled into client components, so only constants and types
 * may live here.
 */

/** Initial page size for `/products` and category pages. */
export const CATALOG_PAGE_SIZE = 48

export type CatalogSort = "popular" | "price-asc" | "price-desc" | "name"

export const CATALOG_SORT_KEYS: readonly string[] = [
  "popular",
  "price-asc",
  "price-desc",
  "name",
]

export type CatalogPageResult<T> = {
  items: T[]
  page: number
  pageSize: number
  total: number
  hasMore: boolean
}
