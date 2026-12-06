import type { Metadata } from "next"
import { AnnouncementBar } from "@/components/announcement-bar"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { FooterGate } from "@/components/footer-gate"
import { BottomTabBar } from "@/components/bottom-tab-bar"
import { CookieConsent } from "@/components/cookie-consent"
import { getAllCategories } from "@/lib/products"

export const metadata: Metadata = {
  title: {
    default: "Abilahome Electronics - Products, Projects & Quotations",
    template: "%s | Abilahome Electronics",
  },
}

export default async function SiteLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const categories = await getAllCategories()

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground pb-[calc(64px+env(safe-area-inset-bottom))] md:pb-0">
      <AnnouncementBar />
      <Header categories={categories} />
      <main className="flex-1">{children}</main>
      <FooterGate>
        <Footer />
      </FooterGate>
      <BottomTabBar />
      <CookieConsent />
    </div>
  )
}
