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
import { CategoryChips } from "@/components/category-chips"
import {
  HeroCarousel,
  type HeroSlide,
} from "@/components/hero-carousel"
import { ProductCard } from "@/components/product-card"
import { ProjectCard } from "@/components/project-card"
import { MessageCircle, Package, Truck } from "lucide-react"
import { getWhatsAppLinkWithMessage } from "@/lib/quote-basket"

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

  const slides: HeroSlide[] = [
    {
      eyebrow: "Abilahome Electronics",
      heading: "Tools, electronics components & project parts",
      body: `Browse ${totalProducts.toLocaleString("en-KE")} products across ${categories.length} ${categories.length === 1 ? "category" : "categories"} — add what you need to your quote.`,
      cta: { href: "/products", label: "Browse products" },
    },
    {
      eyebrow: "Countrywide delivery",
      heading: "We deliver countrywide",
      body: "Through our courier partners. Delivery orders are prepaid.",
      cta: { href: "/quote", label: "Request a quote" },
    },
    {
      eyebrow: "Labs & institutions",
      heading: "Equipping a lab or institution?",
      body: "Get a tailored quotation with your KRA PIN for eTIMS invoicing.",
      cta: {
        href: getWhatsAppLinkWithMessage(
          "Hello Abilahome Electronics, I would like an institution/lab quotation for eTIMS invoicing. Here are the details:",
        ),
        label: "Request an institution quote",
        external: true,
      },
    },
    {
      eyebrow: "Project Assistant",
      heading: "Tell us what you want to build",
      body: "Get a parts list with quantities, wiring steps and a ready quote.",
      cta: { href: "/assistant", label: "Start with the assistant" },
    },
  ]

  return (
    <div className="flex flex-col">
      {/* Category chips — top of the page */}
      {categories.length > 0 && (
        <section className="mx-auto w-full max-w-[1200px] px-4 pt-4 sm:px-6">
          <CategoryChips categories={categories} counts={counts} className="" />
        </section>
      )}

      {/* Hero carousel */}
      <section className="mx-auto w-full max-w-[1200px] px-4 pt-4 sm:px-6 md:pt-6">
        <HeroCarousel slides={slides} />
      </section>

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
            {featuredProducts.slice(0, 8).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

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
