import Link from "next/link"
import type { CategoryList } from "@/lib/products"

export function CategorySidebar({
  categories,
  counts,
  activeSlug,
}: {
  categories: CategoryList[]
  counts: Record<string, number>
  activeSlug?: string
}) {
  if (categories.length === 0) return null

  const total = Object.values(counts).reduce((a, b) => a + b, 0)

  return (
    <aside className="diy-card sticky top-24 hidden p-4 lg:block" aria-label="Categories">
      <h2 className="mb-3 font-heading text-[15px] font-bold text-ink">
        Categories
      </h2>
      <ul className="flex flex-col">
        <li>
          <Link
            href="/products"
            className={`flex min-h-9 items-center justify-between text-[13px] ${
              !activeSlug
                ? "font-semibold text-brand"
                : "text-ink hover:text-brand"
            }`}
          >
            <span>All products</span>
            <span className="text-muted-foreground">{total}</span>
          </Link>
        </li>
        {categories.map((category) => {
          const active = activeSlug === category.slug
          return (
            <li key={category.id}>
              <Link
                href={`/products/${category.slug}`}
                className={`flex min-h-9 items-center justify-between text-[13px] ${
                  active ? "font-semibold text-brand" : "text-ink hover:text-brand"
                }`}
              >
                <span>{category.name}</span>
                <span className="text-muted-foreground">
                  {counts[category.slug] ?? 0}
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </aside>
  )
}
