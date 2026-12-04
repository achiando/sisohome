import type { Metadata } from "next"
import { notFound } from "next/navigation"
import {
  getAllCategories,
  getCategoryBySlug,
  getCategoryCounts,
  getProductsByCategory,
} from "@/lib/products"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { CategorySidebar } from "@/components/category-sidebar"
import { ProductCatalog } from "@/components/product-catalog"

interface CategoryPageProps {
  params: Promise<{ category: string }>
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { category: slug } = await params
  const category = await getCategoryBySlug(slug)
  if (!category) return { title: "Category Not Found" }

  const products = await getProductsByCategory(slug)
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

  const products = await getProductsByCategory(slug)
  const categories = await getAllCategories()
  const counts = await getCategoryCounts()

  return (
    <div className="container mx-auto px-4 py-8 sm:py-10">
      <Breadcrumbs
        items={[
          { name: "Products", path: "/products" },
          { name: category.name, path: `/products/${category.slug}` },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-[250px_1fr] lg:gap-6">
        <CategorySidebar
          categories={categories}
          counts={counts}
          activeSlug={slug}
        />
        <ProductCatalog
          title={category.name}
          description={category.description}
          subtitle={`${products.length} product${products.length === 1 ? "" : "s"}`}
          products={products}
          categories={categories}
          counts={counts}
          activeSlug={slug}
          searchPlaceholder={`Search in ${category.name}`}
        />
      </div>
    </div>
  )
}
