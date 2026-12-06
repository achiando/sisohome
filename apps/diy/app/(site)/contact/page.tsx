import Link from "next/link"
import type { Metadata } from "next"
import { Button } from "@workspace/ui/components/button"
import { Card, CardContent } from "@workspace/ui/components/card"
import { getWhatsAppBaseLink } from "@/lib/quote-basket"
import { ShopMaps } from "@/components/shop-maps"
import { MessageCircle, Mail, ClipboardList } from "lucide-react"

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Contact Abilahome Electronics for product and project quotations. WhatsApp is the fastest way to reach us; email is the fallback.",
  alternates: { canonical: "/contact" },
}

const quoteTips = [
  "Product names or links from the catalog",
  "Quantities for each item (and pack sizes where they matter)",
  "The project name, if your quote started from a project page",
  "Your location and timeline, so we can confirm what is practical",
]

export default function ContactPage() {
  const whatsappLink = getWhatsAppBaseLink()

  return (
    <div className="container mx-auto px-4 py-12">
      <div className="mb-12">
        <h1 className="mb-4 text-4xl font-bold">Contact Abilahome Electronics</h1>
        <p className="max-w-2xl text-xl text-muted-foreground">
          Quotations are handled by a real person. WhatsApp is the fastest
          route; email works when you prefer to write things down.
        </p>
      </div>

      <div className="mb-16 grid grid-cols-1 gap-6 md:grid-cols-3">
        <Card className="border-2 border-brand">
          <CardContent className="p-6 text-center">
            <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-brand-tint text-brand">
              <MessageCircle className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="mb-2 text-xl font-bold">WhatsApp</h2>
            <p className="mb-4 text-muted-foreground">
              Primary contact channel — usually the quickest reply
            </p>
            <a
              href={whatsappLink}
              target="_blank"
              rel="noopener noreferrer"
              className="block"
            >
              <Button variant="primary" size="lg" className="w-full">
                Start WhatsApp Chat
              </Button>
            </a>
          </CardContent>
        </Card>

        <Card variant="outlined">
          <CardContent className="p-6 text-center">
            <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-brand-tint text-brand">
              <Mail className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="mb-2 text-xl font-bold">Email</h2>
            <p className="mb-4 text-muted-foreground">
              For detailed requests and attachments
            </p>
            <a href="mailto:info@abilahome.com" className="block">
              <Button variant="outline" size="lg" className="w-full">
                info@abilahome.com
              </Button>
            </a>
          </CardContent>
        </Card>

        <Card variant="outlined">
          <CardContent className="p-6 text-center">
            <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-brand-tint text-brand">
              <ClipboardList className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="mb-2 text-xl font-bold">Your Quote</h2>
            <p className="mb-4 text-muted-foreground">
              Already picked products? Send the quote you assembled
            </p>
            <Link href="/quote" className="block">
              <Button variant="outline" size="lg" className="w-full">
                Review Your Quote
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      <section className="mb-16 max-w-3xl">
        <h2 className="mb-4 text-2xl font-semibold">What to include</h2>
        <p className="mb-4 text-muted-foreground">
          The more complete the first message, the faster we can price it.
        </p>
        <ul className="space-y-3">
          {quoteTips.map((tip) => (
            <li key={tip} className="flex items-start">
              <span className="mr-2 text-brand" aria-hidden="true">
                ✓
              </span>
              <span className="text-muted-foreground">{tip}</span>
            </li>
          ))}
        </ul>
      </section>

      <div className="mb-16">
        <ShopMaps />
      </div>

      <section className="rounded-2xl bg-muted/50 p-8 text-center">
        <h2 className="mb-4 text-2xl font-bold">Not sure where to start?</h2>
        <p className="mb-6 text-muted-foreground">
          Browse the catalog or open a project — add items as you go, then send
          everything in one message
        </p>
        <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link href="/products">
            <Button variant="primary" size="lg">
              Browse Products
            </Button>
          </Link>
          <Link href="/projects">
            <Button variant="outline" size="lg">
              Explore Projects
            </Button>
          </Link>
        </div>
        <p className="mx-auto mt-6 max-w-xl text-xs text-muted-foreground">
          Messages you send on WhatsApp or email are used only to answer your
          enquiry — see the{" "}
          <Link
            href="/privacy"
            className="font-medium text-brand underline underline-offset-2"
          >
            privacy policy
          </Link>{" "}
          and{" "}
          <Link
            href="/data"
            className="font-medium text-brand underline underline-offset-2"
          >
            your data page
          </Link>
          .
        </p>
      </section>
    </div>
  )
}
