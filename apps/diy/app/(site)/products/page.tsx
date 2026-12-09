import type { Metadata } from "next"
import {
  getAllCategories,
  getCatalogPage,
  getCategoryCounts,
} from "@/lib/products"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { ProductCatalog } from "@/components/product-catalog"

// Always server-rendered: the catalog changes in admin, and an ISR body for
// this page is what previously blew past Vercel's 20MB ISR limit.
export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Products",
  description:
    "Browse DIY tools, electronics components, sensors, modules, wiring and workshop equipment. Add products to your quote and request a quotation on WhatsApp.",
  alternates: { canonical: "/products" },
}

export default async function ProductsPage() {
  const categories = await getAllCategories()
  const { items: products, total } = await getCatalogPage({ page: 1 })
  const counts = await getCategoryCounts()

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6 sm:py-10">
      <Breadcrumbs items={[{ name: "Products", path: "/products" }]} />
      <ProductCatalog
        title="Products"
        subtitle={`Tools, electronics and project parts · ${total} products`}
        products={products}
        total={total}
        categories={categories}
        counts={counts}
        searchPlaceholder="Search products, e.g. HC-SR04, 10k resistor"
      />
    </div>
  )
}
