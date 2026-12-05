import type { Metadata } from "next"
import { getAllCategories, getProductPickerOptions } from "@/lib/products"
import { ProductForm } from "../product-form"

export const metadata: Metadata = {
  title: "Add Product - Abilahome Electronics Admin",
}

export default async function NewProductPage() {
  const [categories, productOptions] = await Promise.all([
    getAllCategories(),
    getProductPickerOptions(),
  ])

  return (
    <ProductForm
      categories={categories.map((category) => ({
        id: category.id,
        name: category.name,
      }))}
      productOptions={productOptions}
    />
  )
}
