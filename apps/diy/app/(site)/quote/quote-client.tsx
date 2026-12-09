"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Minus, Plus, ShoppingBasket, CheckCircle2, ArrowRight } from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { Card, CardContent } from "@workspace/ui/components/card"
import { Badge } from "@workspace/ui/components/badge"
import { Separator } from "@workspace/ui/components/separator"
import {
  getQuoteBasket,
  removeFromQuoteBasket,
  updateQuoteQuantity,
  clearQuoteBasket,
  getItemPriceCents,
  type QuoteItem,
} from "@/lib/quote-basket"
import { formatKsh, VAT_RATE } from "@/lib/money"
import { QuoteLeadForm } from "@/components/quote-lead-form"
import { ShopMaps } from "@/components/shop-maps"
import { Breadcrumbs } from "@/components/breadcrumbs"

interface SavedQuote {
  reference: string
  whatsappUrl: string
  emailHref: string
  snapshot: {
    name: string
    phone: string
    email: string | null
    companyName: string | null
    kraPin: string | null
    deliveryLabel: string
    receivingTown: string | null
    subtotalCents: number
    items: Array<{
      name: string
      quantity: number
      price: string | null
      lineTotal: string | null
    }>
  }
}

function Field({ label, value }: { label: string; value: string | null | undefined }) {
  if (!value) return null
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-sm font-medium">{value}</p>
    </div>
  )
}

export function QuoteClient() {
  const [quoteItems, setQuoteItems] = useState<QuoteItem[]>([])
  const [hydrated, setHydrated] = useState(false)
  const [showLeadForm, setShowLeadForm] = useState(false)
  const [saved, setSaved] = useState<SavedQuote | null>(null)

  useEffect(() => {
    setQuoteItems(getQuoteBasket())
    setHydrated(true)
  }, [])

  const handleRemove = (id: string) => {
    setQuoteItems(removeFromQuoteBasket(id))
  }

  const handleQuantityChange = (id: string, quantity: number) => {
    setQuoteItems(updateQuoteQuantity(id, quantity))
  }

  const handleClear = () => {
    clearQuoteBasket()
    setQuoteItems([])
    setShowLeadForm(false)
  }

  const totalItems = quoteItems.reduce((sum, item) => sum + item.quantity, 0)
  const subtotalCents = quoteItems.reduce((sum, item) => {
    const cents = getItemPriceCents(item)
    return cents === null ? sum : sum + cents * item.quantity
  }, 0)
  const taxCents = Math.round(subtotalCents * VAT_RATE)
  const totalCents = subtotalCents + taxCents
  const hasUnpriced = quoteItems.some((item) => getItemPriceCents(item) === null)

  /* ── Sent confirmation (design 13/14) ── */
  if (saved) {
    const s = saved.snapshot
    return (
      <div className="container mx-auto px-4 py-6 md:py-10">
        <Breadcrumbs items={[{ name: "Quote", path: "/quote" }]} />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px] lg:items-start">
          <div className="space-y-6">
            <div className="diy-card p-5 sm:p-6">
              <div className="mb-4 flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand text-white"
                >
                  <CheckCircle2 className="h-6 w-6" />
                </span>
                <div>
                  <h1 className="text-xl font-bold sm:text-2xl">
                    Quote request sent
                  </h1>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Reference <strong className="text-ink">{saved.reference}</strong>. We will
                    reply on WhatsApp with prices, stock and delivery details.
                  </p>
                </div>
              </div>

              <h2 className="mb-3 text-base font-bold">Your quote request</h2>
              <ul className="divide-y divide-line">
                {s.items.map((item) => (
                  <li
                    key={item.name}
                    className="flex items-start justify-between gap-3 py-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">{item.name}</p>
                      <p className="text-xs text-muted-foreground">Qty {item.quantity}</p>
                    </div>
                    <div className="shrink-0 text-right text-sm font-semibold tabular-nums">
                      {item.lineTotal ?? "On quotation"}
                    </div>
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Estimated subtotal</span>
                <span className="font-bold tabular-nums">
                  {s.subtotalCents > 0
                    ? formatKsh(s.subtotalCents)
                    : "On quotation"}
                </span>
              </div>
            </div>

            <div className="diy-card space-y-4 p-5 sm:p-6">
              <h2 className="text-base font-bold">What happens next</h2>
              <ol className="space-y-3">
                {[
                  {
                    title: "We check stock and prices",
                    body: "You hear from us on WhatsApp.",
                  },
                  {
                    title: "You receive your quotation",
                    body: s.companyName
                      ? "Company quotes include your KRA PIN details."
                      : "Prices, stock and delivery confirmed.",
                  },
                  {
                    title: "You pay in advance",
                    body: "Delivery orders must be paid in advance.",
                  },
                  {
                    title: s.deliveryLabel.startsWith("Countrywide")
                      ? "We dispatch with the courier partner"
                      : "We prepare your collection",
                    body: s.deliveryLabel.startsWith("Countrywide")
                      ? "We send you the courier and receiving details."
                      : "We confirm when your parts are ready to collect.",
                  },
                ].map((step, index) => (
                  <li key={step.title} className="flex gap-3">
                    <span
                      aria-hidden="true"
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand text-xs font-bold text-white"
                    >
                      {index + 1}
                    </span>
                    <div>
                      <p className="text-sm font-semibold">{step.title}</p>
                      <p className="text-xs text-muted-foreground">{step.body}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <a href={saved.whatsappUrl} target="_blank" rel="noopener noreferrer" className="sm:flex-1">
                <Button variant="primary" size="lg" className="w-full">
                  Open WhatsApp chat
                </Button>
              </a>
              <Link href="/products" className="sm:flex-1">
                <Button variant="outline" size="lg" className="w-full">
                  Continue shopping
                </Button>
              </Link>
            </div>
          </div>

          <div className="diy-card space-y-4 p-5 sm:p-6 lg:sticky lg:top-24">
            <h2 className="text-base font-bold">Summary</h2>
            <div className="space-y-3 text-sm">
              <Field label="Delivery" value={s.deliveryLabel} />
              {s.companyName && (
                <div>
                  <p className="text-xs text-muted-foreground">Invoice to</p>
                  <p className="font-medium">{s.companyName}</p>
                  {s.kraPin && (
                    <p className="text-xs text-muted-foreground">
                      KRA PIN {s.kraPin} · eTIMS invoice
                    </p>
                  )}
                </div>
              )}
              <div>
                <p className="text-xs text-muted-foreground">Contact</p>
                <p className="font-medium">
                  {s.name} · {s.phone}
                </p>
                {s.email && (
                  <p className="text-xs text-muted-foreground">{s.email}</p>
                )}
              </div>
              <div className="flex items-center justify-between border-t border-line pt-3">
                <span className="font-semibold">Estimated subtotal</span>
                <span className="font-bold tabular-nums">
                  {s.subtotalCents > 0
                    ? formatKsh(s.subtotalCents)
                    : "On quotation"}
                </span>
              </div>
            </div>
            <a href={saved.emailHref} className="block">
              <Button variant="outline" size="md" className="w-full">
                Email a copy of this request
              </Button>
            </a>
            <button
              type="button"
              className="text-sm text-brand underline-offset-2 hover:underline"
              onClick={() => setSaved(null)}
            >
              Start another quote
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-6 md:py-10">
      <Breadcrumbs items={[{ name: "Quote", path: "/quote" }]} />

      <div className="mb-6 md:mb-8">
        <h1 className="text-2xl font-bold sm:text-3xl md:text-4xl">
          Request your quotation
        </h1>
        <p className="mt-2 text-sm text-muted-foreground md:text-base">
          {!hydrated
            ? "Loading your quote…"
            : quoteItems.length === 0 && !saved
              ? "Your quote is empty. Add products to request a quotation."
              : `${quoteItems.length} product${quoteItems.length !== 1 ? "s" : ""} — ${totalItems} item${totalItems !== 1 ? "s" : ""} in total`}
        </p>
      </div>

      {!hydrated ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px] lg:items-start">
          <div className="space-y-3 md:space-y-4" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <Card key={i}>
                <CardContent className="h-24 animate-pulse bg-muted/50 p-6" />
              </Card>
            ))}
          </div>
          <Card>
            <CardContent className="h-64 animate-pulse bg-muted/50 p-6" />
          </Card>
        </div>
      ) : quoteItems.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center sm:p-12">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-tint text-brand">
              <ShoppingBasket className="h-6 w-6" aria-hidden="true" />
            </div>
            <p className="mb-6 text-muted-foreground">
              No products in your quote yet. Add products to request a quotation.
            </p>
            <Link href="/products">
              <Button variant="primary" size="lg">
                Browse Products
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px] lg:items-start">
          {/* Left: items (mobile first) + form */}
          <div className="space-y-6">
            <section aria-labelledby="quote-items-heading" className="diy-card p-4 sm:p-5">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h2 id="quote-items-heading" className="text-base font-bold">
                  Your quote
                </h2>
                <Button variant="ghost" size="sm" onClick={handleClear}>
                  Clear
                </Button>
              </div>
              <ul className="divide-y divide-line">
                {quoteItems.map((item) => {
                  const unitCents = getItemPriceCents(item)
                  const lineCents =
                    unitCents === null ? null : unitCents * item.quantity
                  return (
                    <li key={item.id} className="py-3">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-semibold sm:text-base">
                            <Link
                              href={`/products/${item.categorySlug}/${item.slug}`}
                              className="transition-colors hover:text-brand"
                            >
                              {item.name}
                            </Link>
                          </h3>
                          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground sm:text-sm">
                            {item.unit && <span>Sold per {item.unit}</span>}
                            {unitCents === null ? (
                              <span>· Price on request</span>
                            ) : (
                              item.price && <span>· {item.price}</span>
                            )}
                            {item.quantity > 1 && lineCents !== null && (
                              <span className="font-medium text-ink">
                                · {formatKsh(lineCents)}
                              </span>
                            )}
                          </div>
                          {item.sourceProject && (
                            <Badge variant="neutral" shape="pill" className="mt-2">
                              For {item.sourceProject}
                            </Badge>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-3 sm:justify-end">
                          <div
                            className="flex items-center rounded-[10px] border border-line"
                            role="group"
                            aria-label={`Quantity for ${item.name}`}
                          >
                            <button
                              type="button"
                              onClick={() =>
                                handleQuantityChange(item.id, item.quantity - 1)
                              }
                              disabled={item.quantity <= 1}
                              aria-label={`Decrease quantity of ${item.name}`}
                              className="h-11 w-11 transition-colors hover:bg-muted-warm disabled:opacity-40"
                            >
                              <Minus className="mx-auto size-4" aria-hidden="true" />
                            </button>
                            <span className="w-10 text-center text-sm font-medium tabular-nums sm:w-12">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                handleQuantityChange(item.id, item.quantity + 1)
                              }
                              aria-label={`Increase quantity of ${item.name}`}
                              className="h-11 w-11 transition-colors hover:bg-muted-warm"
                            >
                              <Plus className="mx-auto size-4" aria-hidden="true" />
                            </button>
                          </div>

                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemove(item.id)}
                            aria-label={`Remove ${item.name} from quote`}
                          >
                            Remove
                          </Button>
                        </div>
                      </div>
                    </li>
                  )
                })}
              </ul>

                <div className="mt-3 border-t border-line pt-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Estimated subtotal</span>
                    <span className="font-bold tabular-nums">
                      {subtotalCents > 0
                        ? formatKsh(subtotalCents)
                        : "Price on request"}
                    </span>
                  </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Final prices, stock and courier charges are confirmed in your
                  quotation.
                </p>
              </div>
            </section>

            {showLeadForm ? (
              <div className="diy-card p-4 sm:p-6">
                <QuoteLeadForm
                  items={quoteItems}
                  onSaved={(result) => {
                    setQuoteItems([])
                    setSaved(result)
                    setShowLeadForm(false)
                  }}
                />
                <button
                  type="button"
                  className="mt-4 text-sm text-muted-foreground underline-offset-2 hover:text-ink hover:underline"
                  onClick={() => setShowLeadForm(false)}
                >
                  Back to summary
                </button>
              </div>
            ) : (
              <div className="diy-card p-4 sm:p-6">
                <h2 className="text-base font-bold">Ready to request?</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Enter your details, choose delivery, then send the quote on
                  WhatsApp. Nothing is ordered or paid online.
                </p>
                <Button
                  variant="primary"
                  size="lg"
                  className="mt-4 w-full"
                  onClick={() => setShowLeadForm(true)}
                >
                  Continue to details
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Button>
                <Link href="/products" className="mt-3 block">
                  <Button variant="outline" size="lg" className="w-full">
                    Continue Browsing
                  </Button>
                </Link>
              </div>
            )}
          </div>

          {/* Right: sticky summary */}
          <aside className="diy-card p-4 sm:p-5 lg:sticky lg:top-24">
            <h2 className="mb-4 text-base font-bold">Quote summary</h2>

            <dl className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-muted-foreground">Subtotal</dt>
                <dd className="font-medium tabular-nums">
                  {subtotalCents > 0
                    ? formatKsh(subtotalCents)
                    : "Price on request"}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-muted-foreground">
                  Tax (VAT {Math.round(VAT_RATE * 100)}%)
                </dt>
                <dd className="font-medium tabular-nums">
                  {subtotalCents > 0 ? formatKsh(taxCents) : "—"}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-muted-foreground">Shipment</dt>
                <dd className="text-muted-foreground">Not included</dd>
              </div>
            </dl>

            <Separator className="my-4" />

            <div className="flex items-center justify-between">
              <span className="text-base font-semibold">Total</span>
              <span className="text-xl font-bold tabular-nums">
                {subtotalCents > 0
                  ? formatKsh(totalCents)
                  : "Price on request"}
              </span>
            </div>

            {hasUnpriced && (
              <p className="mt-2 text-xs text-muted-foreground">
                Items without a listed price are excluded from the total and priced
                in your quotation.
              </p>
            )}

            <div className="mt-5 space-y-3">
              {!showLeadForm && (
                <Button
                  variant="primary"
                  size="lg"
                  className="w-full"
                  onClick={() => setShowLeadForm(true)}
                >
                  Send quote on WhatsApp
                </Button>
              )}
              <Link href="/products" className="block">
                <Button variant="outline" size="lg" className="w-full">
                  Continue Browsing
                </Button>
              </Link>
            </div>

            <p className="mt-4 text-xs text-muted-foreground">
              You will enter your name, phone and delivery choice. We save the quote
              for our team first, then open WhatsApp with the full list.
            </p>
          </aside>
        </div>
      )}

      <div className="mt-8">
        <ShopMaps />
      </div>
    </div>
  )
}
