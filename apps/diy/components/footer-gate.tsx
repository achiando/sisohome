"use client"

import { usePathname } from "next/navigation"

/**
 * The Assistant is a full-viewport chat page: no page scroll, no footer.
 * Everything else keeps the site footer.
 */
export function FooterGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  if (pathname === "/assistant") return null
  return <>{children}</>
}
