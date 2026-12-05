"use client"

import Link from "next/link"
import { Search, ShoppingBasket } from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { Badge } from "@workspace/ui/components/badge"
import { Input } from "@workspace/ui/components/input"
import { MobileNavigation } from "./mobile-navigation"
import { getQuoteBasketCount, QUOTE_BASKET_EVENT } from "@/lib/quote-basket"
import { useEffect, useState } from "react"
import type { CategoryList } from "@/lib/products"

const QUICK_SEARCHES = ["Soldering", "Arduino", "Sensors", "Starter kits"]

export function Header({ categories = [] }: { categories?: CategoryList[] }) {
  const [quoteCount, setQuoteCount] = useState(0)

  useEffect(() => {
    const syncCount = () => setQuoteCount(getQuoteBasketCount())
    syncCount()
    window.addEventListener(QUOTE_BASKET_EVENT, syncCount)
    return () => window.removeEventListener(QUOTE_BASKET_EVENT, syncCount)
  }, [])

  const navCategories = categories.slice(0, 6)

  return (
    <header className="sticky top-0 z-50 w-full border-b border-line bg-white">
      {/* Top row: logo · search · actions */}
      <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-3 px-4 sm:gap-6 sm:px-6">
        <MobileNavigation categories={categories} />

        <Link
          href="/"
          className="flex shrink-0 items-center gap-1.5 font-heading text-lg font-bold tracking-tight text-ink sm:text-xl"
        >
          Abilahome
          <span className="text-brand">Electronics</span>
        </Link>

        <form
          action="/search"
          method="get"
          role="search"
          className="hidden min-w-0 flex-1 md:block"
        >
          <Input
            type="search"
            name="q"
            placeholder="Search parts, e.g. HC-SR04, 10k resistor"
            aria-label="Search products and projects"
            leftIcon={<Search className="size-4" aria-hidden="true" />}
            className="diy-input h-12 border-ink bg-cream pl-11 text-ink placeholder:text-muted-foreground focus-visible:border-ink focus-visible:ring-cta"
          />
        </form>

        <Link href="/assistant" className="hidden lg:block">
          <Button
            variant="primary"
            size="md"
            className="rounded-[10px] font-semibold"
          >
            Project Assistant
          </Button>
        </Link>

        <Link
          href="/quote"
          aria-label={
            quoteCount > 0
              ? `Your quote, ${quoteCount} item${quoteCount === 1 ? "" : "s"}`
              : "Your quote"
          }
          className="relative hidden sm:block"
        >
          <Button
            variant="secondary"
            size="md"
            className="rounded-[10px] font-semibold"
          >
            <ShoppingBasket className="h-4 w-4" aria-hidden="true" />
            Quote{quoteCount > 0 ? ` (${quoteCount})` : ""}
          </Button>
        </Link>

        {/* Mobile: basket icon with badge */}
        <Link
          href="/quote"
          aria-label={
            quoteCount > 0
              ? `Your quote, ${quoteCount} item${quoteCount === 1 ? "" : "s"}`
              : "Your quote"
          }
          className="relative -mr-1 rounded-xl p-2.5 text-ink hover:bg-muted sm:hidden"
        >
          <ShoppingBasket className="h-6 w-6" aria-hidden="true" />
          {quoteCount > 0 && (
            <Badge className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-cta px-1 text-xs font-bold text-ink">
              {quoteCount > 99 ? "99+" : quoteCount}
            </Badge>
          )}
        </Link>
      </div>

      {/* Mobile: search bar + quick chips (design) */}
      <div className="border-t border-line bg-white px-4 pt-3 pb-3 md:hidden">
        <form action="/search" method="get" role="search">
          <Input
            type="search"
            name="q"
            placeholder="Search parts, e.g. HC-SR04, 10k resistor"
            aria-label="Search products and projects"
            leftIcon={<Search className="size-4" aria-hidden="true" />}
            className="diy-input h-12 border-ink bg-cream pl-11 text-ink placeholder:text-muted-foreground focus-visible:border-ink focus-visible:ring-cta"
          />
        </form>
        <div className="scrollbar-none -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-0.5">
          {QUICK_SEARCHES.map((query) => (
            <Link
              key={query}
              href={`/search?q=${encodeURIComponent(query)}`}
              className="shrink-0 rounded-full border border-line bg-cream px-3.5 py-2 text-[13px] whitespace-nowrap text-ink"
            >
              {query}
            </Link>
          ))}
        </div>
      </div>

      {/* Second row: category nav */}
      <nav
        className="mx-auto hidden max-w-[1200px] gap-7 overflow-x-auto px-6 text-sm font-medium md:flex"
        aria-label="Main navigation"
      >
        <Link
          href="/products"
          className="flex min-h-11 items-center font-semibold text-ink hover:text-brand"
        >
          All products
        </Link>
        {navCategories.map((category) => (
          <Link
            key={category.id}
            href={`/products/${category.slug}`}
            className="flex min-h-11 items-center whitespace-nowrap text-ink hover:text-brand"
          >
            {category.name}
          </Link>
        ))}
        <Link
          href="/projects"
          className="flex min-h-11 items-center whitespace-nowrap text-ink hover:text-brand"
        >
          Projects
        </Link>
        <Link
          href="/quote"
          className="ml-auto flex min-h-11 items-center whitespace-nowrap font-semibold text-brand hover:underline"
        >
          Lab &amp; institution quotes
        </Link>
      </nav>
    </header>
  )
}
