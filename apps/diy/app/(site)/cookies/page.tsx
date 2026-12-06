import type { Metadata } from "next"
import { LegalPageView } from "@/components/legal-page-view"
import { getCookiesPage } from "@/lib/legal-content"

const page = getCookiesPage()

export const metadata: Metadata = {
  title: page.title,
  description: page.description,
  alternates: { canonical: "/cookies" },
}

export default function CookiesPage() {
  return <LegalPageView page={page} />
}
