import Link from "next/link"
import Image from "next/image"
import { formatProductPrice } from "@/lib/money"
import type { ProductWithCategory } from "@/lib/products"
import { AddToQuoteButton } from "./add-to-quote-button"

export function ProductCard({
  product,
  matchReasons,
}: {
  product: ProductWithCategory
  matchReasons?: string[]
}) {
  const images = Array.isArray(product.images) ? product.images : []
  const first = images[0] as { url?: string; alt?: string } | undefined
  const imageUrl =
    first && typeof first.url === "string" ? first.url : null
  const imageAlt =
    first && typeof first.alt === "string" && first.alt
      ? first.alt
      : product.name
  const price = formatProductPrice(product.priceCents)
  const showUnit = Boolean(product.unit && product.unit !== "Each")

  return (
    <article className="diy-card flex h-full flex-col overflow-hidden transition-shadow hover:shadow-md">
      <Link
        href={`/products/${product.category.slug}/${product.slug}`}
        className="group flex flex-1 flex-col gap-1.5 p-3"
      >
        <div className="diy-placeholder relative aspect-[4/3] overflow-hidden">
          {imageUrl ? (
            <Image
              src={imageUrl}
              alt={imageAlt}
              fill
              sizes="(min-width: 1024px) 25vw, 50vw"
              className="object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full items-center justify-center">
              <p className="text-xs text-muted-foreground">Image coming soon</p>
            </div>
          )}
        </div>

        <p className="text-xs text-muted-foreground">
          {product.category.name}
        </p>
        <h3 className="line-clamp-2 text-sm leading-snug font-semibold text-ink group-hover:text-brand">
          {product.name}
        </h3>
        {matchReasons && matchReasons.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {matchReasons.map((reason) => (
              <span
                key={reason}
                className="rounded-full bg-cta/15 px-1.5 py-0.5 text-[10px] font-medium text-ink"
              >
                {reason}
              </span>
            ))}
          </div>
        )}
        <div className="mt-auto pt-1">
          {price ? (
            <p className="font-heading text-[17px] font-bold text-ink">
              {price}
            </p>
          ) : (
            <p className="text-xs font-medium text-muted-foreground">
              Price on request
            </p>
          )}
          {showUnit && (
            <p className="text-[11px] text-muted-foreground">
              per {product.unit}
            </p>
          )}
        </div>
      </Link>

      <div className="px-3 pb-3">
        <AddToQuoteButton product={product} />
      </div>
    </article>
  )
}
