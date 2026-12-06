import type { Metadata } from "next"
import { Card, CardContent, CardHeader, CardTitle } from "@workspace/ui/components/card"
import { DataRequestForm } from "@/components/data-request-form"

export const metadata: Metadata = {
  title: "Your data",
  description:
    "Download or delete the personal data Abilahome Electronics holds about you — quote requests and consent records — under Kenya's Data Protection Act 2019.",
  alternates: { canonical: "/data" },
  robots: { index: false },
}

export default function DataPage() {
  return (
    <div className="container mx-auto max-w-2xl px-4 py-12">
      <p className="text-sm font-semibold uppercase tracking-wide text-brand">
        Data protection
      </p>
      <h1 className="mb-3 mt-2 text-4xl font-bold">Your data</h1>
      <p className="mb-8 text-lg text-muted-foreground">
        Request a copy of the personal data we hold about you, or ask us to
        delete it. This covers quote requests you submitted on this site and
        the consent records tied to them.
      </p>

      <Card className="mb-8">
        <CardHeader>
          <CardTitle>Download or delete</CardTitle>
        </CardHeader>
        <CardContent>
          <DataRequestForm />
        </CardContent>
      </Card>

      <section className="space-y-4 text-sm text-muted-foreground">
        <h2 className="text-lg font-semibold text-foreground">How we match</h2>
        <p>
          Enter the phone number you used on your quote. If that quote included
          an email address, you must enter it too — this prevents anyone with
          only a phone number from deleting your records.
        </p>
        <h2 className="text-lg font-semibold text-foreground">
          What is included
        </h2>
        <p>
          Quote references, contact details, line items, totals, status, and
          the consent proof (policy version and timestamp) recorded when you
          submitted. Cookie preferences stored only in your browser are not on
          our server — clear them in{" "}
          <a
            href="/cookies"
            className="font-medium text-brand underline underline-offset-2"
          >
            the cookie policy
          </a>
          .
        </p>
        <h2 className="text-lg font-semibold text-foreground">
          Prefer to ask a person?
        </h2>
        <p>
          Email{" "}
          <a
            href="mailto:info@abilahome.com"
            className="font-medium text-brand underline underline-offset-2"
          >
            info@abilahome.com
          </a>{" "}
          with the phone number on your quote and we will handle the request
          within the timelines set by Kenya&apos;s Data Protection Act 2019.
        </p>
      </section>
    </div>
  )
}
