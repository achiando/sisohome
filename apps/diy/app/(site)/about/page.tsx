import Link from "next/link"
import type { Metadata } from "next"
import { Button } from "@workspace/ui/components/button"
import { Card, CardContent } from "@workspace/ui/components/card"
import {
  Search,
  ClipboardList,
  MessageCircle,
  Wrench,
  FolderKanban,
} from "lucide-react"

export const metadata: Metadata = {
  title: "About",
  description:
    "Abilahome Electronics is a product discovery and shopping platform for DIY tools, electronics and project parts. Browse, add to your cart and order on WhatsApp.",
  alternates: { canonical: "/about" },
}

const steps = [
  {
    icon: Search,
    title: "Discover",
    body: "Browse categories, search the catalog or open a project to see what a build needs.",
  },
  {
    icon: ClipboardList,
    title: "Build your cart",
    body: "Add products with quantities — or add a whole project's parts list in one action.",
  },
  {
    icon: MessageCircle,
    title: "Send it on WhatsApp",
    body: "Your cart becomes a clear message. No account, no checkout, no payment online.",
  },
  {
    icon: Wrench,
    title: "We confirm your order",
    body: "We confirm stock, delivery and payment with you directly.",
  },
]

export default function AboutPage() {
  return (
    <div className="container mx-auto px-4 py-12">
      <div className="mb-12">
        <h1 className="mb-4 text-4xl font-bold">About Abilahome Electronics</h1>
        <p className="max-w-2xl text-xl text-muted-foreground">
          A product discovery and shopping platform for people who build,
          repair and automate things.
        </p>
      </div>

      <section className="mb-16 max-w-3xl">
        <h2 className="mb-4 text-2xl font-semibold">What DIY Is</h2>
        <p className="mb-4 text-muted-foreground">
          DIY is the technical catalog arm of Abilahome Electronics: tools,
          workshop equipment, electronics components, modules, sensors, wiring,
          power and other project parts — organised so you can find what a job
          actually needs instead of guessing.
        </p>
        <p className="mb-4 text-muted-foreground">
          Alongside the catalog, the Projects section shows complete builds with
          their steps and the exact parts involved, so a project page can become
          a cart in one click.
        </p>
        <p className="text-muted-foreground">
          DIY is a shop without an online checkout: you browse, add parts to
          your cart and send your order on WhatsApp, where stock, delivery
          and payment are confirmed by a person.
        </p>
      </section>

      <section className="mb-16">
        <h2 className="mb-6 text-2xl font-semibold">How It Works</h2>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, index) => (
            <Card key={step.title} variant="outlined">
              <CardContent className="p-6">
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-brand-tint text-brand">
                  <step.icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <p className="mb-1 text-xs font-semibold text-muted-foreground uppercase">
                  Step {index + 1}
                </p>
                <h3 className="mb-1 font-semibold">{step.title}</h3>
                <p className="text-sm text-muted-foreground">{step.body}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="mb-16">
        <h2 className="mb-6 text-2xl font-semibold">What You&apos;ll Find</h2>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <Card variant="outlined">
            <CardContent className="p-6">
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-brand-tint text-brand">
                <Wrench className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="mb-2 text-lg font-semibold">Products</h3>
              <p className="mb-4 text-sm text-muted-foreground">
                Browse by category — sensors, modules, prototyping parts,
                electrical, tools and more — with clear specifications on each
                product.
              </p>
              <Link href="/products">
                <Button variant="outline" size="md">
                  Browse Products
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card variant="outlined">
            <CardContent className="p-6">
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-brand-tint text-brand">
                <FolderKanban className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="mb-2 text-lg font-semibold">Projects</h3>
              <p className="mb-4 text-sm text-muted-foreground">
                Practical builds explained step by step, each linked to the
                products it uses — add a project&apos;s parts to your cart in
                one action.
              </p>
              <Link href="/projects">
                <Button variant="outline" size="md">
                  Explore Projects
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </section>

      <section className="rounded-2xl bg-muted/50 p-8 text-center">
        <h2 className="mb-4 text-2xl font-bold">
          Questions or a project in mind?
        </h2>
        <p className="mb-6 text-muted-foreground">
          WhatsApp is the fastest way to reach us — email works too
        </p>
        <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link href="/contact">
            <Button variant="primary" size="lg">
              Contact Us
            </Button>
          </Link>
          <Link href="/cart">
            <Button variant="outline" size="lg">
              View Your Cart
            </Button>
          </Link>
        </div>
      </section>
    </div>
  )
}
