import type { Metadata } from "next"
import { LegalPageView } from "@/components/legal-page-view"
import { getTermsPage } from "@/lib/legal-content"

const page = getTermsPage()

export const metadata: Metadata = {
  title: page.title,
  description: page.description,
  alternates: { canonical: "/terms" },
}

export default function TermsPage() {
  return <LegalPageView page={page} />
}
