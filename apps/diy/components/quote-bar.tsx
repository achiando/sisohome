"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { getQuoteBasketCount, QUOTE_BASKET_EVENT } from "@/lib/quote-basket"

export function QuoteBar() {
  const [count, setCount] = useState(0)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const sync = () => setCount(getQuoteBasketCount())
    sync()
    setReady(true)
    window.addEventListener(QUOTE_BASKET_EVENT, sync)
    return () => window.removeEventListener(QUOTE_BASKET_EVENT, sync)
  }, [])

  if (!ready || count === 0) return null

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white px-4 py-2.5 pb-[max(10px,env(safe-area-inset-bottom))] lg:hidden">
      <div className="mx-auto flex max-w-lg items-center gap-3">
        <p className="flex-1 text-[13px] text-ink">
          <b className="font-semibold">{count}</b>{" "}
          {count === 1 ? "item" : "items"} in your quote
        </p>
        <Link
          href="/quote"
          className="diy-btn diy-btn bg-cta px-[18px] text-cta-foreground"
        >
          View quote
        </Link>
      </div>
    </div>
  )
}
