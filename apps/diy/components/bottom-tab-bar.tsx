"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useState } from "react"
import {
  getQuoteBasketCount,
  QUOTE_BASKET_EVENT,
} from "@/lib/quote-basket"

const tabs = [
  { href: "/", label: "Home" },
  { href: "/products", label: "Shop" },
  { href: "/assistant", label: "Assistant" },
  { href: "/projects", label: "Projects" },
  { href: "/quote", label: "Quote" },
] as const

function TabIcon({ label }: { label: (typeof tabs)[number]["label"] }) {
  const shared = {
    className: "h-6 w-6 fill-none stroke-current stroke-[1.8]",
    viewBox: "0 0 24 24",
    "aria-hidden": true as const,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  }

  switch (label) {
    case "Home":
      return (
        <svg {...shared}>
          <path d="M4 11l8-7 8 7v9H4z" />
        </svg>
      )
    case "Shop":
      return (
        <svg {...shared}>
          <rect x="4" y="4" width="7" height="7" />
          <rect x="13" y="4" width="7" height="7" />
          <rect x="4" y="13" width="7" height="7" />
          <rect x="13" y="13" width="7" height="7" />
        </svg>
      )
    case "Assistant":
      return (
        <svg {...shared}>
          <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" />
        </svg>
      )
    case "Projects":
      return (
        <svg {...shared}>
          <path d="M9 4h6M8 8h8M6 12h12M4 16h16" />
        </svg>
      )
    case "Quote":
      return (
        <svg {...shared}>
          <path d="M3 4h2l2.4 11h10.2L20 8H6.2" />
          <circle cx="9" cy="19" r="1.4" />
          <circle cx="17" cy="19" r="1.4" />
        </svg>
      )
  }
}

function isTabActive(href: string, pathname: string) {
  if (href === "/") return pathname === "/"
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function BottomTabBar() {
  const pathname = usePathname()
  const [quoteCount, setQuoteCount] = useState(0)

  useEffect(() => {
    const syncCount = () => setQuoteCount(getQuoteBasketCount())
    syncCount()
    window.addEventListener(QUOTE_BASKET_EVENT, syncCount)
    return () => window.removeEventListener(QUOTE_BASKET_EVENT, syncCount)
  }, [])

  return (
    <nav
      aria-label="Bottom navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white px-1 pt-1.5 pb-[calc(6px+env(safe-area-inset-bottom))] md:hidden"
    >
      <ul className="flex">
        {tabs.map((tab) => {
          const active = isTabActive(tab.href, pathname)
          return (
            <li key={tab.href} className="flex-1">
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={`relative flex min-h-[52px] flex-col items-center justify-center gap-0.5 text-[11px] no-underline ${
                  active ? "font-semibold text-brand" : "text-muted-foreground"
                }`}
              >
                <span className="relative">
                  <TabIcon label={tab.label} />
                  {tab.label === "Quote" && quoteCount > 0 && (
                    <span
                      aria-hidden="true"
                      className="absolute -top-1.5 -right-2.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-cta px-1 text-[10px] leading-none font-bold text-ink"
                    >
                      {quoteCount > 99 ? "99+" : quoteCount}
                    </span>
                  )}
                </span>
                {tab.label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
