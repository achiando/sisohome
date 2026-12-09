import Link from "next/link"
import type { Metadata } from "next"
import { ExternalLink } from "lucide-react"
import { Badge } from "@workspace/ui/components/badge"
import { requireAdmin } from "@/lib/admin"
import { AdminNav } from "./admin-nav"
import { LogoutButton } from "./logout-button"
import { MobileBottomNav } from "./mobile-bottom-nav"

export const metadata: Metadata = {
  robots: { index: false, follow: false },
}

export default async function AdminPanelLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  await requireAdmin()

  return (
    <div className="min-h-screen bg-muted/30">
      <div className="flex min-h-screen w-full flex-col md:flex-row">
        <aside
          data-print-hide
          className="flex w-full flex-col gap-5 border-b border-border bg-card p-4 md:w-60 md:shrink-0 md:border-r md:border-b-0 md:p-5 xl:w-64"
        >
          <div className="flex items-center justify-between gap-3 md:block">
            <Link href="/admin" className="flex items-center gap-2">
              <span className="text-sm font-semibold tracking-tight">
                Abilahome Electronics
              </span>
              <Badge className="text-[10px] tracking-wider uppercase">
                Admin
              </Badge>
            </Link>
            <div className="md:hidden">
              <LogoutButton compact />
            </div>
          </div>

          <AdminNav />

          <div className="mt-auto hidden flex-col gap-2 md:flex">
            <Link
              href="/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-line px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted"
            >
              <ExternalLink className="h-4 w-4" aria-hidden />
              View storefront
            </Link>
            <LogoutButton />
          </div>
        </aside>

        <main className="min-w-0 flex-1 p-4 pb-24 md:p-6 md:pb-8 lg:p-8">
          {children}
        </main>
      </div>

      <MobileBottomNav />
    </div>
  )
}
