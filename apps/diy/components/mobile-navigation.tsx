"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Button } from "@workspace/ui/components/button"
import {
  Sheet,
  SheetContent,
  SheetTrigger,
  SheetTitle,
} from "@workspace/ui/components/sheet"
import { Badge } from "@workspace/ui/components/badge"
import {
  getQuoteBasketCount,
  getWhatsAppBaseLink,
  QUOTE_BASKET_EVENT,
} from "@/lib/quote-basket"
import type { CategoryList } from "@/lib/products"

const baseNavigation = [
  { name: "All products", href: "/products" },
  { name: "Projects", href: "/projects" },
  { name: "Project Assistant", href: "/assistant" },
  { name: "Your quote", href: "/quote" },
  { name: "About", href: "/about" },
  { name: "Contact", href: "/contact" },
]

export function MobileNavigation({
  categories = [],
}: {
  categories?: CategoryList[]
}) {
  const pathname = usePathname()
  const [isOpen, setIsOpen] = useState(false)
  const [quoteCount, setQuoteCount] = useState(0)

  // No category list on the focused Assistant / Quote pages
  const hideCategories =
    pathname === "/assistant" || pathname === "/quote"

  useEffect(() => {
    const syncCount = () => setQuoteCount(getQuoteBasketCount())
    syncCount()
    window.addEventListener(QUOTE_BASKET_EVENT, syncCount)
    return () => window.removeEventListener(QUOTE_BASKET_EVENT, syncCount)
  }, [])

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <button
          className="-ml-2 p-2 text-ink md:hidden"
          aria-label="Open menu"
        >
          <svg
            className="h-6 w-6"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 7h16M4 12h16M4 17h16"
            />
          </svg>
        </button>
      </SheetTrigger>
      <SheetContent side="left" className="w-80 border-line bg-white">
        <SheetTitle className="font-heading text-xl font-bold text-ink">
          Abilahome <span className="text-brand">Electronics</span>
        </SheetTitle>

        <nav className="mt-6 flex-1" aria-label="Mobile navigation">
          <ul className="space-y-1">
            {baseNavigation.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setIsOpen(false)}
                  className="flex min-h-11 items-center rounded-lg px-2 text-base font-medium text-ink transition-colors hover:bg-accent hover:text-brand"
                >
                  {item.name}
                </Link>
              </li>
            ))}
          </ul>

          {categories.length > 0 && !hideCategories && (
            <>
              <p className="mt-6 mb-2 px-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                Categories
              </p>
              <ul className="space-y-1">
                {categories.slice(0, 8).map((category) => (
                  <li key={category.id}>
                    <Link
                      href={`/products/${category.slug}`}
                      onClick={() => setIsOpen(false)}
                      className="flex min-h-11 items-center rounded-lg px-2 text-base text-ink transition-colors hover:bg-accent hover:text-brand"
                    >
                      {category.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </nav>

        <div className="mt-6 space-y-3">
          <a
            href={getWhatsAppBaseLink()}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setIsOpen(false)}
          >
            <Button
              variant="primary"
              size="lg"
              className="w-full rounded-[10px] font-semibold"
            >
              WhatsApp
            </Button>
          </a>
          <Link
            href="/quote"
            onClick={() => setIsOpen(false)}
            className="relative block"
          >
            <Button
              variant="outline"
              size="lg"
              className="w-full rounded-[10px] border-ink font-semibold text-ink"
            >
              Get a Quote
            </Button>
            {quoteCount > 0 && (
              <Badge className="absolute -top-2 -right-2 flex h-5 w-5 items-center justify-center rounded-full bg-cta text-xs font-bold text-ink">
                {quoteCount}
              </Badge>
            )}
          </Link>
        </div>
      </SheetContent>
    </Sheet>
  )
}
