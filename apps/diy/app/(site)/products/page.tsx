import type { Metadata } from "next"
import {
  getAllCategories,
  getAllProducts,
  getCategoryCounts,
} from "@/lib/products"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { CategorySidebar } from "@/components/category-sidebar"
import { ProductCatalog } from "@/components/product-catalog"

export const revalidate = 60

export const metadata: Metadata = {
  title: "Products",
  description:
    "Browse DIY tools, electronics components, sensors, modules, wiring and workshop equipment. Add products to your quote and request a quotation on WhatsApp.",
  alternates: { canonical: "/products" },
}

export default async function ProductsPage() {
  const categories = await getAllCategories()
  const products = await getAllProducts()
  const counts = await getCategoryCounts()
  const total = Object.values(counts).reduce((a, b) => a + b, 0)

  return (
    <div className="container mx-auto px-4 py-8 sm:py-10">
      <Breadcrumbs items={[{ name: "Products", path: "/products" }]} />

      <div className="grid gap-6 lg:grid-cols-[250px_1fr] lg:gap-6">
        <CategorySidebar categories={categories} counts={counts} />
        <ProductCatalog
          title="Products"
          subtitle={`Tools, electronics and project parts · ${total} products`}
          products={products}
          categories={categories}
          counts={counts}
          searchPlaceholder="Search products, e.g. HC-SR04, 10k resistor"
        />
      </div>
    </div>
  )
}
