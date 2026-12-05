import Link from "next/link"
import type { Metadata } from "next"
import { Button } from "@workspace/ui/components/button"
import {
  getAllCategories,
  getCategoryCounts,
  getFeaturedProducts,
} from "@/lib/products"
import {
  getFeaturedProjects,
  getAllProjects,
  type ProjectListItem,
} from "@/lib/projects"
import { ProductCard } from "@/components/product-card"
import { ProjectCard } from "@/components/project-card"
import { MessageCircle, Package, Truck } from "lucide-react"
import {
  getWhatsAppLinkWithMessage,
} from "@/lib/quote-basket"

export const revalidate = 60

export const metadata: Metadata = {
  description:
    "Discover DIY tools, electronics components and project parts, see practical projects to build, and request a quotation on WhatsApp.",
  alternates: { canonical: "/" },
}

export default async function HomePage() {
  const categories = await getAllCategories()
  const counts = await getCategoryCounts()
  const featuredProducts = await getFeaturedProducts()
  const featuredProjects = await getFeaturedProjects()
  const allProjects = featuredProjects.length > 0 ? [] : await getAllProjects()
  const projects: ProjectListItem[] = [
    ...featuredProjects,
    ...allProjects,
  ].slice(0, 6)

  const totalProducts = Object.values(counts).reduce((sum, n) => sum + n, 0)

  return (
    <div className="flex flex-col">
      {/* Project Assistant hero + desktop stats */}
      <section className="mx-auto w-full max-w-[1200px] px-4 pt-4 sm:px-6 md:pt-6">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.4fr_1fr] lg:gap-5">
          <div className="flex flex-col gap-3 rounded-2xl bg-brand p-5 text-white sm:gap-4 sm:p-7 lg:p-8">
            <p className="flex items-center gap-2 text-xs font-semibold tracking-[0.06em] text-cta uppercase">
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" />
              </svg>
              Project Assistant
            </p>
            <h1 className="font-heading text-2xl leading-[1.15] font-bold sm:text-3xl lg:text-4xl">
              Tell us what you want to build
            </h1>
            <p className="text-sm leading-snug text-brand-soft sm:text-base lg:text-lg">
              Get a parts list with quantities, wiring steps and a ready quote.
            </p>
            <div
              className="flex min-h-12 items-center rounded-[10px] bg-white px-4 text-sm text-muted-foreground"
              aria-hidden="true"
            >
              e.g. Automatic water tank level alarm
            </div>
            <Link href="/assistant" className="w-full sm:w-auto sm:self-start">
              <Button
                variant="primary"
                size="lg"
                className="w-full rounded-[10px] font-semibold sm:w-auto"
              >
                Start with the assistant
              </Button>
            </Link>
          </div>

          {/* Desktop-only: design mobile home goes hero → categories */}
          <div className="hidden gap-3 lg:grid lg:grid-cols-1">
            <div className="diy-card flex flex-col justify-center gap-1.5 p-5">
              <b className="font-heading text-[28px] leading-none font-bold text-ink">
                {totalProducts}
              </b>
              <span className="text-[13px] text-muted-foreground">
                products in {categories.length}{" "}
                {categories.length === 1 ? "category" : "categories"}
              </span>
            </div>
            <div className="diy-card flex flex-col justify-center gap-1.5 p-5">
              <b className="font-heading text-[28px] leading-none font-bold text-ink">
                1 message
              </b>
              <span className="text-[13px] text-muted-foreground">
                sends your whole quote on WhatsApp
              </span>
            </div>
            <div className="diy-card flex flex-col justify-center gap-2 p-5 sm:col-span-2 lg:col-span-1">
              <b className="text-[15px] text-ink">
                Equipping a lab or institution?
              </b>
              <span className="text-[13px] text-muted-foreground">
                Quotes with your KRA PIN for eTIMS invoicing.
              </span>
              <a
                href={getWhatsAppLinkWithMessage(
                  "Hello Abilahome Electronics, I would like an institution/lab quotation for eTIMS invoicing. Here are the details:"
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="diy-btn mt-1 w-full border-[1.5px] border-ink bg-transparent text-ink sm:w-auto sm:self-start"
              >
                Request an institution quote
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Shop by category */}
      {categories.length > 0 && (
        <section className="mx-auto w-full max-w-[1200px] px-4 pt-6 sm:px-6 md:pt-8">
          <div className="mb-3 flex items-baseline justify-between gap-3 md:mb-4">
            <h2 className="font-heading text-xl font-bold text-ink md:text-2xl">
              Shop by category
            </h2>
            <Link
              href="/products"
              className="flex min-h-11 items-center text-[13px] font-semibold text-brand hover:underline md:text-sm"
            >
              View all
            </Link>
          </div>
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3 md:grid-cols-4 lg:grid-cols-6">
            {categories.map((category) => (
              <Link
                key={category.id}
                href={`/products/${category.slug}`}
                className="diy-card flex min-h-24 flex-col items-center justify-center gap-2 p-3 text-center transition-shadow hover:shadow-md md:min-h-[88px]"
              >
                <span
                  className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-brand-tint text-brand"
                  aria-hidden="true"
                >
                  <Package className="h-4 w-4" />
                </span>
                <span className="text-xs leading-tight font-semibold text-ink md:text-[13px]">
                  {category.name}
                </span>
                <span className="text-[12px] font-normal text-muted-foreground">
                  {counts[category.slug] ?? 0}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Featured deals */}
      {featuredProducts.length > 0 && (
        <section className="mx-auto w-full max-w-[1200px] px-4 pt-6 sm:px-6 md:pt-8">
          <div className="mb-3 flex items-baseline justify-between gap-3 md:mb-4">
            <h2 className="font-heading text-xl font-bold text-ink md:text-2xl">
              Featured deals
            </h2>
            <Link
              href="/products"
              className="flex min-h-11 items-center text-[13px] font-semibold text-brand hover:underline md:text-sm"
            >
              All products
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {featuredProducts.slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* Build something with it */}
      {projects.length > 0 && (
        <section className="mx-auto w-full max-w-[1200px] px-4 pt-6 sm:px-6 md:pt-8">
          <div className="mb-1">
            <h2 className="font-heading text-xl font-bold text-ink md:text-2xl">
              Build something with it
            </h2>
            <p className="mt-0.5 text-[13px] text-muted-foreground md:text-sm">
              Every project lists the parts you need
            </p>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 md:mt-4 lg:grid-cols-3">
            {projects.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
          <div className="mt-4">
            <Link href="/projects" className="inline-block w-full sm:w-auto">
              <Button
                variant="outline"
                size="lg"
                className="w-full rounded-[10px] border-[1.5px] border-ink bg-transparent font-semibold text-ink hover:bg-ink hover:text-white sm:w-auto"
              >
                Explore all projects
              </Button>
            </Link>
          </div>
        </section>
      )}

      {/* Countrywide delivery */}
      <section className="mx-auto w-full max-w-[1200px] px-4 pt-6 sm:px-6 md:pt-8">
        <div className="diy-card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:gap-5 sm:p-6">
          <span
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] bg-brand-tint text-brand"
            aria-hidden="true"
          >
            <Truck className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold tracking-[0.06em] text-brand uppercase">
              Countrywide delivery
            </p>
            <h2 className="mt-1 font-heading text-lg font-bold text-ink sm:text-xl">
              We deliver countrywide
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Through our courier partners. Delivery orders are prepaid.
            </p>
          </div>
          <Link
            href="/quote"
            className="diy-btn shrink-0 bg-cta px-5 text-cta-foreground sm:ml-auto"
          >
            Request a quote
          </Link>
        </div>
      </section>

      {/* Tip cards */}
      <section className="mx-auto w-full max-w-[1200px] px-4 pt-6 pb-8 sm:px-6 md:pt-8 md:pb-12">
        <div className="flex flex-col gap-2.5 md:flex-row md:gap-4">
          <div className="diy-card flex flex-1 items-center gap-3 p-4">
            <MessageCircle
              className="h-6 w-6 shrink-0 text-brand"
              aria-hidden="true"
            />
            <p className="text-[13px] leading-snug text-ink md:text-sm">
              <strong>Quote on WhatsApp.</strong> Send your whole list in one
              message.
            </p>
          </div>
          <div className="diy-card flex flex-1 items-center gap-3 p-4">
            <Package
              className="h-6 w-6 shrink-0 text-brand"
              aria-hidden="true"
            />
            <p className="text-[13px] leading-snug text-ink md:text-sm">
              <strong>Equipping a lab?</strong> Schools and institutions get a
              tailored quote.
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
