"use client"

import Link from "next/link"
import Image from "next/image"
import { Search, ShoppingBasket, X } from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { Badge } from "@workspace/ui/components/badge"
import { MobileNavigation } from "./mobile-navigation"
import { SearchBox } from "./search-box"
import { getQuoteBasketCount, QUOTE_BASKET_EVENT } from "@/lib/quote-basket"
import { useEffect, useState } from "react"
import type { CategoryList } from "@/lib/products"

const SEARCH_INPUT_CLASS =
  "diy-input h-12 border-ink bg-cream pl-11 text-ink placeholder:text-muted-foreground focus-visible:border-ink focus-visible:ring-cta"

export function Header({ categories = [] }: { categories?: CategoryList[] }) {
  const [quoteCount, setQuoteCount] = useState(0)
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)

  useEffect(() => {
    const syncCount = () => setQuoteCount(getQuoteBasketCount())
    syncCount()
    window.addEventListener(QUOTE_BASKET_EVENT, syncCount)
    return () => window.removeEventListener(QUOTE_BASKET_EVENT, syncCount)
  }, [])

  return (
    <header className="sticky top-0 z-50 w-full border-b border-line bg-white">
      {/* Single row: menu · logo · search · actions (base nav lives in the footer) */}
      <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-3 px-4 sm:gap-6 sm:px-6">
        {!mobileSearchOpen && <MobileNavigation categories={categories} />}

        {mobileSearchOpen && (
          <button
            type="button"
            onClick={() => setMobileSearchOpen(false)}
            aria-label="Close search"
            className="rounded-xl p-2.5 text-ink hover:bg-muted md:hidden"
          >
            <X className="h-6 w-6" aria-hidden="true" />
          </button>
        )}

        <Link
          href="/"
          className={
            mobileSearchOpen
              ? "hidden md:flex md:items-center"
              : "flex flex-1 items-center md:flex-none md:shrink-0"
          }
          aria-label="Abilahome Electronics — home"
        >
          <Image
            src="/abila-home-logo-preview.png"
            alt="Abilahome Electronics"
            width={1200}
            height={420}
            priority
            className="h-9 w-auto sm:h-10"
          />
        </Link>

        {/* Desktop combobox — always mounted so resizing keeps a full header */}
        <SearchBox
          className="hidden min-w-0 flex-1 md:block"
          inputClassName={SEARCH_INPUT_CLASS}
        />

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
          className="relative hidden md:block"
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

        {/* Mobile: inline search row, or search + cart icons (no words) */}
        {mobileSearchOpen ? (
          <SearchBox
            autoFocus
            className="min-w-0 flex-1 md:hidden"
            inputClassName={SEARCH_INPUT_CLASS}
          />
        ) : (
          <>
            <button
              type="button"
              onClick={() => setMobileSearchOpen(true)}
              aria-label="Search"
              className="rounded-xl p-2.5 text-ink hover:bg-muted md:hidden"
            >
              <Search className="h-6 w-6" aria-hidden="true" />
            </button>
            <Link
              href="/quote"
              aria-label={
                quoteCount > 0
                  ? `Your quote, ${quoteCount} item${quoteCount === 1 ? "" : "s"}`
                  : "Your quote"
              }
              className="relative -mr-1 rounded-xl p-2.5 text-ink hover:bg-muted md:hidden"
            >
              <ShoppingBasket className="h-6 w-6" aria-hidden="true" />
              {quoteCount > 0 && (
                <Badge className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-cta px-1 text-xs font-bold text-ink">
                  {quoteCount > 99 ? "99+" : quoteCount}
                </Badge>
              )}
            </Link>
          </>
        )}
      </div>
    </header>
  )
}
