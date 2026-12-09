"use client"

import { useCallback, useDeferredValue, useEffect, useRef, useState } from "react"
import Link from "next/link"
import { Search } from "lucide-react"
import { CategoryChips } from "@/components/category-chips"
import { ProductCard } from "@/components/product-card"
import type { CatalogSort, CatalogPageResult } from "@/lib/catalog"
import type { CategoryList, ProductWithCategory } from "@/lib/products"

type SortKey = CatalogSort

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "popular", label: "Popular" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "name", label: "Name A–Z" },
]

interface ProductCatalogProps {
  title: string
  description?: string | null
  subtitle?: string
  products: ProductWithCategory[]
  total: number
  categories: CategoryList[]
  counts: Record<string, number>
  activeSlug?: string
  searchPlaceholder?: string
}

type CatalogError = { message: string; retry?: () => void }

async function fetchCatalogPage(params: {
  page: number
  q: string
  sort: SortKey
  category?: string
}): Promise<CatalogPageResult<ProductWithCategory>> {
  const search = new URLSearchParams()
  if (params.category) search.set("category", params.category)
  if (params.q) search.set("q", params.q)
  search.set("sort", params.sort)
  search.set("page", String(params.page))
  const res = await fetch(`/api/products?${search.toString()}`)
  if (!res.ok) throw new Error(`catalog request failed (${res.status})`)
  const data = (await res.json()) as { success?: boolean } & CatalogPageResult<ProductWithCategory>
  if (!data.success || !Array.isArray(data.items)) throw new Error("catalog response invalid")
  return data
}

/**
 * Server-backed catalog: the SSR page seeds the first 48 products plus
 * the full-set total; search, sort and "Show more" hit GET /api/products
 * so every view reflects the full product set (D6).
 */
export function ProductCatalog({
  title,
  description,
  subtitle,
  products,
  total: initialTotal,
  categories,
  counts,
  activeSlug,
  searchPlaceholder,
}: ProductCatalogProps) {
  const [query, setQuery] = useState("")
  const [sort, setSort] = useState<SortKey>("popular")
  const [items, setItems] = useState(products)
  const [total, setTotal] = useState(initialTotal)
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState<"idle" | "refreshing" | "loading-more">("idle")
  const [error, setError] = useState<CatalogError | null>(null)
  // Bumped by the error Retry button; re-runs the refresh effect below.
  const [retryTick, setRetryTick] = useState(0)

  const deferredQuery = useDeferredValue(query)
  const deferredQ = deferredQuery.trim()

  // (q, sort) of the last successful load — the refresh effect only
  // fetches when these differ, so mount / StrictMode double-runs skip.
  const loadedRef = useRef({ q: "", sort: "popular" as SortKey })
  // Monotonic sequence: only the newest request may write state.
  const seqRef = useRef(0)

  const refresh = useCallback(
    async (q: string, sortKey: SortKey) => {
      const seq = ++seqRef.current
      setStatus("refreshing")
      setError(null)
      try {
        const data = await fetchCatalogPage({ page: 1, q, sort: sortKey, category: activeSlug })
        if (seq !== seqRef.current) return
        setItems(data.items)
        setTotal(data.total)
        setPage(1)
        loadedRef.current = { q, sort: sortKey }
        setError(null)
      } catch {
        if (seq !== seqRef.current) return
        setError({
          message: "Couldn't load products. Check your connection and try again.",
          retry: () => setRetryTick((t) => t + 1),
        })
      } finally {
        if (seq === seqRef.current) setStatus("idle")
      }
    },
    [activeSlug],
  )

  // Refetch when the deferred search text, sort, or a Retry click changes
  // (not on mount: the loadedRef guard skips when nothing actually changed).
  useEffect(() => {
    const q = deferredQ
    if (q === loadedRef.current.q && sort === loadedRef.current.sort) return
    void refresh(q, sort)
  }, [deferredQ, sort, refresh, retryTick])

  const handleShowMore = async () => {
    if (status !== "idle") return
    const q = deferredQ
    const seq = ++seqRef.current
    setStatus("loading-more")
    try {
      const data = await fetchCatalogPage({ page: page + 1, q, sort, category: activeSlug })
      if (seq !== seqRef.current) return
      setItems((prev) => {
        const seen = new Set(prev.map((p) => p.id))
        return [...prev, ...data.items.filter((p) => !seen.has(p.id))]
      })
      setPage((p) => p + 1)
      setTotal(data.total)
      loadedRef.current = { q, sort }
      setError(null)
    } catch {
      if (seq !== seqRef.current) return
      // The Show more button itself doubles as the retry for this case.
      setError({ message: "Couldn't load more products. Check your connection and try again." })
    } finally {
      if (seq === seqRef.current) setStatus("idle")
    }
  }

  return (
    <div className="pb-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold text-ink sm:text-3xl">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-1 text-[13px] text-muted-foreground">{subtitle}</p>
          )}
          {description && !subtitle && (
            <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
              {description}
            </p>
          )}
        </div>
      </div>

      <CategoryChips
        categories={categories}
        counts={counts}
        activeSlug={activeSlug}
        className="mb-6"
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="relative flex-1">
          <span className="sr-only">
            {searchPlaceholder || `Search in ${title}`}
          </span>
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={searchPlaceholder || `Search in ${title}`}
            className="diy-input h-12 rounded-xl border-ink bg-cream pl-10 text-[14px] outline-none focus:ring-2 focus:ring-cta"
          />
        </label>

        <label className="flex items-center gap-2 text-[13px] font-semibold text-ink">
          Sort
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            className="diy-input h-12 w-full min-w-[180px] sm:w-auto"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <p className="mb-4 text-[13px] text-muted-foreground" aria-live="polite">
        {total <= items.length
          ? `${total} product${total === 1 ? "" : "s"}`
          : `${items.length} of ${total} products`}
      </p>

      {error && (
        <div
          role="alert"
          className="mb-4 flex flex-col items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-center"
        >
          <p className="text-sm text-destructive">{error.message}</p>
          {error.retry && (
            <button
              type="button"
              onClick={() => error.retry?.()}
              className="diy-btn min-w-[140px] border border-ink bg-white px-5 text-ink"
            >
              Retry
            </button>
          )}
        </div>
      )}

      {items.length > 0 ? (
        <>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {items.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          {items.length < total && (
            <div className="mt-6 flex justify-center">
              <button
                type="button"
                onClick={() => void handleShowMore()}
                disabled={status !== "idle"}
                className="diy-btn min-w-[200px] bg-ink px-6 text-white disabled:opacity-60"
              >
                {status === "loading-more"
                  ? "Loading…"
                  : `Show more (${total - items.length} remaining)`}
              </button>
            </div>
          )}
        </>
      ) : status === "refreshing" ? (
        <div className="diy-card p-8 text-center" aria-live="polite">
          <p className="text-muted-foreground">Loading products…</p>
        </div>
      ) : (
        <div className="diy-card p-8 text-center">
          <p className="text-muted-foreground">
            No products matched{query ? ` “${query}”` : ""}.
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            Tell us what you need and we&apos;ll help you source it.
          </p>
          <Link
            href="/quote"
            className="diy-btn mt-5 inline-flex bg-cta px-6 text-cta-foreground"
          >
            Request a quote
          </Link>
        </div>
      )}

      <div className="diy-card mt-12 p-6 text-center sm:p-8">
        <h2 className="font-heading text-xl font-bold text-ink sm:text-2xl">
          Can&apos;t find what you need?
        </h2>
        <p className="mx-auto mt-2 max-w-md text-[15px] text-muted-foreground">
          Tell us what you&apos;re looking for and we&apos;ll help you source it
        </p>
        <Link
          href="/quote"
          className="diy-btn mt-5 inline-flex bg-cta px-6 text-cta-foreground"
        >
          Request a Quote
        </Link>
      </div>
    </div>
  )
}
