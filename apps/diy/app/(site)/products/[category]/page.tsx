import type { Metadata } from "next"
import { notFound } from "next/navigation"
import {
  getAllCategories,
  getCatalogPage,
  getCategoryBySlug,
  getCategoryCounts,
  getProductsByCategory,
} from "@/lib/products"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { ProductCatalog } from "@/components/product-catalog"

interface CategoryPageProps {
  params: Promise<{ category: string }>
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { category: slug } = await params
  const category = await getCategoryBySlug(slug)
  if (!category) return { title: "Category Not Found" }

  const products = await getProductsByCategory(slug, 1)
  const base = {
    title: category.name,
    description:
      category.description ||
      `Browse ${category.name} products. Add what you need to your quote and request a quotation on WhatsApp.`,
    alternates: { canonical: `/products/${category.slug}` },
  }

  // Google: empty categories should not be indexed as thin doorway pages.
  if (products.length === 0) {
    return { ...base, robots: { index: false } }
  }

  return base
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { category: slug } = await params
  const category = await getCategoryBySlug(slug)
  if (!category) notFound()

  const { items: products, total } = await getCatalogPage({ category: slug, page: 1 })
  const categories = await getAllCategories()
  const counts = await getCategoryCounts()

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6 sm:py-10">
      <Breadcrumbs
        items={[
          { name: "Products", path: "/products" },
          { name: category.name, path: `/products/${category.slug}` },
        ]}
      />
      <ProductCatalog
        title={category.name}
        description={category.description}
        subtitle={`${total} product${total === 1 ? "" : "s"}`}
        products={products}
        total={total}
        categories={categories}
        counts={counts}
        activeSlug={slug}
        searchPlaceholder={`Search in ${category.name}`}
      />
    </div>
  )
}
