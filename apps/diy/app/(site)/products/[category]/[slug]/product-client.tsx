"use client"

import { useState } from "react"
import Link from "next/link"
import Image from "next/image"
import { Minus, Plus } from "lucide-react"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  addToQuoteBasket,
  getQuoteBasketCount,
  getWhatsAppBaseLink,
  getWhatsAppLinkWithMessage,
  type QuoteItem,
} from "@/lib/quote-basket"
import type { ProductWithCategory } from "@/lib/products"
import { parseProjectImages } from "@/lib/project-images"
import type { ProjectListItem } from "@/lib/projects"
import { formatProductPrice } from "@/lib/money"
import { parseSpecifications } from "@/lib/specifications"
import { ProductCard } from "@/components/product-card"
import { ProjectCard } from "@/components/project-card"
import { ShopMaps } from "@/components/shop-maps"

interface ProductClientProps {
  product: ProductWithCategory
  oftenBoughtWith: ProductWithCategory[]
  recommendedProducts: ProductWithCategory[]
  relatedProjects: ProjectListItem[]
  projectsTitle: string
}

export function ProductClient({
  product,
  oftenBoughtWith,
  recommendedProducts,
  relatedProjects,
  projectsTitle,
}: ProductClientProps) {
  const [addedToQuote, setAddedToQuote] = useState(false)
  const [quoteCount, setQuoteCount] = useState(0)
  const [selectedImage, setSelectedImage] = useState(0)
  const [quantity, setQuantity] = useState(1)
  const price = formatProductPrice(product.priceCents)
  const packMatch = product.unit?.match(/^Pack of (\d+)$/)
  const packSize = packMatch ? Number(packMatch[1]) : null
  const soldPer = product.unit && product.unit !== "Each" ? product.unit : null

  const handleAddToQuote = () => {
    const quoteItem: QuoteItem = {
      id: product.id,
      name: product.name,
      categorySlug: product.category.slug,
      slug: product.slug,
      quantity,
      unit: product.unit,
      price: formatProductPrice(product.priceCents),
      priceCents: product.priceCents,
      sourceProject: null,
    }

    addToQuoteBasket(quoteItem)
    setQuoteCount(getQuoteBasketCount())
    setAddedToQuote(true)
    setTimeout(() => setAddedToQuote(false), 3000)
  }

  const whatsappHref = getWhatsAppLinkWithMessage(
    `Hello Abilahome Electronics, I have a question about ${product.name} (${product.category.name}).`,
  )

  const specifications = parseSpecifications(product.specifications)
  const images = Array.isArray(product.images)
    ? (product.images as { url: string; alt?: string }[]).filter(
        (image): image is { url: string; alt?: string } =>
          Boolean(image) && typeof image.url === "string",
      )
    : []

  const scrollRow =
    "flex snap-x gap-3 overflow-x-auto pb-2 scrollbar-none sm:gap-4"
  const scrollItem = "w-[68%] shrink-0 snap-start sm:w-[45%] md:w-[31%] lg:w-[23%]"

  return (
    <div className="pb-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.1fr_1fr] lg:gap-8">
        {/* Product image gallery */}
        <div>
          {images.length > 0 && images[selectedImage] ? (
            <>
              <div className="diy-placeholder relative aspect-square overflow-hidden rounded-none sm:rounded-2xl">
                <Image
                  src={images[selectedImage].url}
                  alt={images[selectedImage].alt || product.name}
                  fill
                  sizes="(min-width: 1024px) 50vw, 100vw"
                  className="object-cover"
                  priority
                />
                {images.length > 1 && (
                  <div
                    className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5"
                    aria-hidden="true"
                  >
                    {images.map((_, i) => (
                      <span
                        key={i}
                        className={`h-2 w-2 rounded-full ${
                          i === selectedImage ? "bg-ink" : "bg-ink/30"
                        }`}
                      />
                    ))}
                  </div>
                )}
              </div>
              {images.length > 1 && (
                <div className="mt-2.5 flex gap-2 overflow-x-auto pb-1 scrollbar-none">
                  {images.map((img, i) => (
                    <button
                      key={img.url}
                      type="button"
                      onClick={() => setSelectedImage(i)}
                      aria-label={`Show image ${i + 1} of ${product.name}`}
                      aria-pressed={selectedImage === i}
                      className={`relative h-16 w-16 shrink-0 cursor-pointer overflow-hidden rounded-xl bg-muted-warm transition-all sm:h-20 sm:w-20 ${
                        selectedImage === i
                          ? "ring-2 ring-ink"
                          : "hover:ring-2 hover:ring-ink/40"
                      }`}
                    >
                      <Image
                        src={img.url}
                        alt={img.alt || product.name}
                        fill
                        sizes="80px"
                        className="object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="diy-placeholder flex aspect-square items-center justify-center rounded-none sm:rounded-2xl">
              <p className="text-muted-foreground">Product image coming soon</p>
            </div>
          )}
        </div>

        {/* Product info */}
        <div className="flex flex-col gap-2">
          <Link
            href={`/products/${product.category.slug}`}
            className="text-[12px] font-semibold text-brand hover:underline sm:text-[13px]"
          >
            {product.category.name}
          </Link>

          <h1 className="font-heading text-2xl leading-tight font-bold text-ink sm:text-3xl lg:text-[34px]">
            {product.name}
          </h1>
          <p className="text-[14px] leading-relaxed text-muted-foreground sm:text-[15px]">
            {product.shortDesc}
          </p>

          {price ? (
            <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="font-heading text-[28px] font-bold text-ink sm:text-4xl">
                {price}
              </span>
              {soldPer && (
                <span className="text-[13px] font-semibold text-ink">
                  per {soldPer}
                </span>
              )}
              <span className="text-[13px] font-semibold text-brand">
                Final pricing confirmed in your quote
              </span>
            </div>
          ) : (
            <div className="mt-1">
              <span className="font-heading text-xl font-bold text-ink sm:text-2xl">
                Price on request
              </span>
            </div>
          )}

          {soldPer && (
            <p className="text-[13px] text-muted-foreground">
              Sold per{" "}
              <span className="font-medium text-ink">{soldPer}</span>
              {packSize ? (
                <>
                  {" "}
                  — the quantity below counts{" "}
                  <span className="font-medium text-ink">
                    packs, not individual pieces
                  </span>
                  {" "}
                  ({product.unit} = {packSize} pieces)
                </>
              ) : null}
            </p>
          )}

          {/* Quantity + primary CTA */}
          <div className="mt-2 flex gap-2.5">
            <div
              className="diy-card flex h-12 flex-[0_0_130px] items-center justify-between px-1"
              role="group"
              aria-label={
                packSize
                  ? `Quantity — number of packs of ${packSize}`
                  : soldPer
                    ? `Quantity — number of ${soldPer.toLowerCase()}s`
                    : "Quantity"
              }
            >
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity <= 1}
                aria-label="Decrease quantity"
                className="flex h-11 w-11 items-center justify-center text-xl text-ink transition hover:bg-muted-warm disabled:opacity-40"
              >
                <Minus className="size-4" aria-hidden="true" />
              </button>
              <span
                className="min-w-7 text-center text-sm font-semibold tabular-nums"
                aria-live="polite"
              >
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                aria-label="Increase quantity"
                className="flex h-11 w-11 items-center justify-center text-xl text-ink transition hover:bg-muted-warm"
              >
                <Plus className="size-4" aria-hidden="true" />
              </button>
            </div>

            <Button
              type="button"
              variant="primary"
              size="lg"
              onClick={handleAddToQuote}
              className="h-12 flex-1 rounded-[10px] font-semibold"
            >
              {addedToQuote
                ? `Added to quote ✓ (${quoteCount})`
                : "Add to quote"}
            </Button>
          </div>

          {addedToQuote && (
            <Link href="/quote" className="mt-1 block">
              <Button variant="outline" size="md" className="w-full rounded-[10px]">
                View quote →
              </Button>
            </Link>
          )}

          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="diy-btn mt-2 border-[1.5px] border-ink bg-transparent text-ink hover:bg-ink hover:text-white"
          >
            Ask about this part on WhatsApp
          </a>

          <div className="diy-card mt-2 p-3.5 text-[13px] leading-relaxed">
            <b className="font-semibold text-ink">
              Buying for a company or school?
            </b>
            <span className="mt-0.5 block text-muted-foreground">
              Add your KRA PIN on the quote page and we issue an eTIMS invoice.
            </span>
          </div>

          <p className="mt-1 text-center text-[13px] text-muted-foreground sm:text-left">
            No payment now — your quote is sent to us for confirmation.
          </p>
        </div>
      </div>

      {/* Overview */}
      {product.description && (
        <section className="mt-10 lg:mt-14">
          <h2 className="mb-3 font-heading text-lg font-bold text-ink sm:text-xl md:text-2xl">
            Overview
          </h2>
          <p className="max-w-3xl whitespace-pre-line text-[15px] leading-relaxed text-muted-foreground">
            {product.description}
          </p>
        </section>
      )}

      {/* Specifications */}
      {specifications.length > 0 && (
        <section className="mt-10 lg:mt-14">
          <h2 className="mb-3 font-heading text-lg font-bold text-ink sm:text-xl md:text-2xl">
            Specifications
          </h2>
          <dl className="diy-card max-w-3xl px-3.5 text-[13px] sm:text-sm">
            {specifications.map((spec, index) => (
              <div
                key={`${spec.label}-${spec.material}`}
                className={`flex min-h-14 items-center justify-between gap-4 py-3 ${
                  index > 0 ? "border-t border-line" : ""
                }`}
              >
                <dt className="text-muted-foreground">{spec.label}</dt>
                <dd className="flex items-center gap-2 text-right font-semibold text-ink">
                  {spec.material}
                  {spec.pieces !== null && (
                    <Badge variant="neutral" shape="pill">
                      {spec.pieces} {spec.pieces === 1 ? "piece" : "pieces"}
                    </Badge>
                  )}
                </dd>
              </div>
            ))}
            <div className="flex min-h-14 items-center justify-between gap-4 border-t border-line py-3">
              <dt className="text-muted-foreground">Category</dt>
              <dd className="font-semibold text-ink">{product.category.name}</dd>
            </div>
          </dl>
        </section>
      )}

      {/* Projects using this product — design list rows */}
      {relatedProjects.length > 0 && (
        <section className="mt-10 lg:mt-14" aria-label="Related projects">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <h2 className="font-heading text-lg font-bold text-ink sm:text-xl md:text-2xl">
              {projectsTitle}
            </h2>
            <Link
              href="/projects"
              className="text-[13px] font-semibold text-brand hover:underline"
            >
              All projects →
            </Link>
          </div>
          <div className="flex max-w-3xl flex-col gap-2.5">
            {relatedProjects.slice(0, 6).map((project) => {
              const cover = parseProjectImages(project.images)[0]
              return (
              <Link
                key={project.id}
                href={`/projects/${project.slug}`}
                className="diy-card group flex items-center gap-3 p-3 transition hover:shadow-sm"
              >
                <div className="diy-placeholder relative h-14 w-14 shrink-0 overflow-hidden rounded-lg sm:h-16 sm:w-16">
                  {cover ? (
                    <Image
                      src={cover.url}
                      alt={cover.alt || project.title}
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  ) : null}
                </div>
                <span className="flex-1 text-sm font-semibold text-ink group-hover:text-brand">
                  {project.title}
                </span>
                <span className="text-[13px] text-muted-foreground">
                  View project
                </span>
              </Link>
              )
            })}
          </div>
        </section>
      )}

      {/* Often bought with — admin picks + quote-history co-occurrence */}
      {oftenBoughtWith.length > 0 && (
        <section className="mt-10 lg:mt-14" aria-label="Often bought with">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <h2 className="font-heading text-lg font-bold text-ink sm:text-xl md:text-2xl">
              Often bought with
            </h2>
          </div>
          <div className={scrollRow}>
            {oftenBoughtWith.map((related) => (
              <div key={related.id} className={scrollItem}>
                <ProductCard product={related} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Recommended — same-category siblings (always available fallback) */}
      {recommendedProducts.length > 0 && (
        <section className="mt-10 lg:mt-14" aria-label="Recommended products">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <h2 className="font-heading text-lg font-bold text-ink sm:text-xl md:text-2xl">
              Recommended
            </h2>
            <Link
              href={`/products/${product.category.slug}`}
              className="text-[13px] font-semibold text-brand hover:underline"
            >
              More in {product.category.name} →
            </Link>
          </div>
          <div className={scrollRow}>
            {recommendedProducts.map((related) => (
              <div key={related.id} className={scrollItem}>
                <ProductCard product={related} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Secondary project cards only if list rows not used above */}
      {relatedProjects.length > 0 && relatedProjects.length > 6 && (
        <section className="mt-10 lg:mt-14" aria-label="More projects">
          <h2 className="mb-3 font-heading text-lg font-bold text-ink sm:text-xl md:text-2xl">
            More projects
          </h2>
          <div className={scrollRow}>
            {relatedProjects.slice(6).map((project) => (
              <div
                key={project.id}
                className="w-[78%] shrink-0 snap-start sm:w-[48%] md:w-[32%] lg:w-[24%]"
              >
                <ProjectCard project={project} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* WhatsApp CTA */}
      <section className="diy-card mt-10 p-6 text-center lg:mt-14 sm:p-8">
        <h2 className="mb-2 font-heading text-lg font-bold text-ink sm:text-xl md:text-2xl">
          Request a Quotation
        </h2>
        <p className="mx-auto mb-5 max-w-md text-[15px] text-muted-foreground">
          Add this product to your quote — or message us directly if you have a
          question first
        </p>
        <div className="flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            href="/quote"
            className="diy-btn bg-cta px-6 text-cta-foreground"
          >
            Review Your Quote
          </Link>
          <a
            href={getWhatsAppBaseLink()}
            target="_blank"
            rel="noopener noreferrer"
            className="diy-btn border-[1.5px] border-ink bg-transparent px-6 text-ink"
          >
            Ask on WhatsApp
          </a>
        </div>
      </section>

      <div className="mt-8">
        <ShopMaps />
      </div>
    </div>
  )
}
