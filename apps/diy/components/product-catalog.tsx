"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { Search } from "lucide-react"
import { CategoryChips } from "@/components/category-chips"
import { ProductCard } from "@/components/product-card"
import type { CategoryList, ProductWithCategory } from "@/lib/products"

type SortKey = "popular" | "price-asc" | "price-desc" | "name"

const PAGE_SIZE = 24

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
  categories: CategoryList[]
  counts: Record<string, number>
  activeSlug?: string
  searchPlaceholder?: string
}

function sortProducts(products: ProductWithCategory[], key: SortKey) {
  const list = [...products]
  switch (key) {
    case "price-asc":
      return list.sort((a, b) => a.priceCents - b.priceCents)
    case "price-desc":
      return list.sort((a, b) => b.priceCents - a.priceCents)
    case "name":
      return list.sort((a, b) => a.name.localeCompare(b.name))
    default:
      return list
  }
}

export function ProductCatalog({
  title,
  description,
  subtitle,
  products,
  categories,
  counts,
  activeSlug,
  searchPlaceholder,
}: ProductCatalogProps) {
  const [query, setQuery] = useState("")
  const [sort, setSort] = useState<SortKey>("popular")
  const [visible, setVisible] = useState(PAGE_SIZE)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    let list = products
    if (q) {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.shortDesc.toLowerCase().includes(q) ||
          p.category.name.toLowerCase().includes(q),
      )
    }
    return sortProducts(list, sort)
  }, [products, query, sort])

  const total = products.length
  const shown = filtered.slice(0, visible)
  const remaining = filtered.length - shown.length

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
            onChange={(e) => {
              setQuery(e.target.value)
              setVisible(PAGE_SIZE)
            }}
            placeholder={searchPlaceholder || `Search in ${title}`}
            className="diy-input h-12 rounded-xl border-ink bg-cream pl-10 text-[14px] outline-none focus:ring-2 focus:ring-cta"
          />
        </label>

        <label className="flex items-center gap-2 text-[13px] font-semibold text-ink">
          Sort
          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value as SortKey)
              setVisible(PAGE_SIZE)
            }}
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
        {filtered.length === total
          ? `${total} product${total === 1 ? "" : "s"}`
          : `${filtered.length} of ${total} products`}
      </p>

      {filtered.length > 0 ? (
        <>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {shown.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          {remaining > 0 && (
            <div className="mt-6 flex justify-center">
              <button
                type="button"
                onClick={() => setVisible((current) => current + PAGE_SIZE)}
                className="diy-btn min-w-[200px] bg-ink px-6 text-white"
              >
                Show more ({remaining} remaining)
              </button>
            </div>
          )}
        </>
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
