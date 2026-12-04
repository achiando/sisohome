"use client"

import { useState } from "react"
import Link from "next/link"
import {
  addProjectToQuoteBasket,
  getQuoteBasketCount,
  type QuoteItem,
} from "@/lib/quote-basket"

type ProjectProduct = {
  id: string
  name: string
  categorySlug: string
  slug: string
  quantity: number
  unit: string | null
  price: string | null
  priceCents?: number | null
}

type ProjectPayload = {
  id: string
  title: string
  products: ProjectProduct[]
}

export function AddProjectToQuote({
  project,
  quantities,
  label = "Add all parts to quote",
  helperText,
}: {
  project: ProjectPayload
  /** Optional per-product quantity overrides (e.g. assistant steppers). */
  quantities?: Record<string, number>
  label?: string
  helperText?: string
}) {
  const [added, setAdded] = useState(false)
  const [quoteCount, setQuoteCount] = useState(0)

  if (project.products.length === 0) return null

  const handleAdd = () => {
    const items: QuoteItem[] = project.products.map((product) => ({
      id: product.id,
      name: product.name,
      categorySlug: product.categorySlug,
      slug: product.slug,
      quantity: quantities?.[product.id] ?? product.quantity,
      unit: product.unit,
      price: product.price,
      priceCents: product.priceCents ?? null,
      sourceProject: project.title,
    }))

    addProjectToQuoteBasket(items)
    setQuoteCount(getQuoteBasketCount())
    setAdded(true)
    setTimeout(() => setAdded(false), 4000)
  }

  const helper =
    helperText ??
    `Adds all ${project.products.length} products with their suggested quantities. You can edit everything in your quote.`

  return (
    <div>
      <button
        type="button"
        onClick={handleAdd}
        className="diy-btn w-full bg-cta text-cta-foreground"
      >
        {added ? `Added to quote ✓ (${quoteCount})` : label}
      </button>
      <p className="mt-2 text-center text-[12px] text-muted-foreground">
        {helper}
      </p>
      {added && (
        <Link href="/quote" className="mt-2 block">
          <span className="diy-btn w-full border-[1.5px] border-ink bg-transparent text-ink">
            View quote →
          </span>
        </Link>
      )}
    </div>
  )
}
