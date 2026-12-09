"use client"

import { useState } from "react"
import { Check, Plus } from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { formatProductPrice } from "@/lib/money"
import { addToQuoteBasket, type QuoteItem } from "@/lib/quote-basket"

interface AddToQuoteButtonProduct {
  id: string
  name: string
  slug: string
  unit: string | null
  priceCents: number
  category: { slug: string }
}

export function AddToQuoteButton({
  product,
  variant = "dark",
  className,
}: {
  product: AddToQuoteButtonProduct
  variant?: "dark" | "yellow"
  className?: string
}) {
  const [added, setAdded] = useState(false)

  const handleAdd = () => {
    const quoteItem: QuoteItem = {
      id: product.id,
      name: product.name,
      categorySlug: product.category.slug,
      slug: product.slug,
      quantity: 1,
      unit: product.unit,
      price: formatProductPrice(product.priceCents),
      priceCents: product.priceCents,
      sourceProject: null,
    }

    addToQuoteBasket(quoteItem)
    setAdded(true)
    setTimeout(() => setAdded(false), 2500)
  }

  const Icon = added ? Check : Plus

  return (
    <Button
      type="button"
      variant={added ? "secondary" : "primary"}
      size="md"
      className={[
        "w-full rounded-[10px] font-semibold",
        added ? "" : variant === "dark" ? "!bg-ink !text-white" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      aria-label={added ? "Added to quote" : `Add ${product.name} to quote`}
      onClick={handleAdd}
    >
      <Icon className="size-4" aria-hidden="true" />
      <span>{added ? "Added to quote" : "Add to quote"}</span>
    </Button>
  )
}
