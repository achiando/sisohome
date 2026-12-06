import type { Metadata } from "next"
import { LegalPageView } from "@/components/legal-page-view"
import { getPrivacyPage } from "@/lib/legal-content"

const page = getPrivacyPage()

export const metadata: Metadata = {
  title: page.title,
  description: page.description,
  alternates: { canonical: "/privacy" },
}

export default function PrivacyPage() {
  return <LegalPageView page={page} />
}
