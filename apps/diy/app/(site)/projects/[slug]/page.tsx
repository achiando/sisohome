import Link from "next/link"
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import Image from "next/image"
import {
  getProjectBySlug,
  getRelatedProjects,
  parseProjectImages,
  parseProjectSteps,
} from "@/lib/projects"
import { getWhatsAppBaseLink } from "@/lib/quote-basket"
import { formatKsh } from "@/lib/money"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { ProjectCard } from "@/components/project-card"
import { QuoteBar } from "@/components/quote-bar"
import { AddProjectToQuote } from "@/components/add-project-to-quote"

interface ProjectPageProps {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: ProjectPageProps): Promise<Metadata> {
  const { slug } = await params
  const project = await getProjectBySlug(slug)

  if (!project) {
    return {
      title: "Project Not Found",
      description: "The requested project could not be found.",
    }
  }

  return {
    title: project.seoTitle || project.title,
    description: project.seoDesc || project.shortDesc,
    alternates: { canonical: `/projects/${project.slug}` },
  }
}

export default async function ProjectDetailPage({ params }: ProjectPageProps) {
  const { slug } = await params
  const project = await getProjectBySlug(slug)

  if (!project) {
    notFound()
  }

  const relatedProjects = await getRelatedProjects(project)
  const images = parseProjectImages(project.images)
  const steps = parseProjectSteps(project.steps)
  const [heroImage, ...galleryImages] = images
  const hasProducts = project.products.length > 0

  const totalCents = project.products.reduce(
    (sum, link) => sum + (link.product.priceCents || 0),
    0,
  )
  const total = hasProducts && totalCents > 0 ? formatKsh(totalCents) : null

  return (
    <div className="pb-10">
      <div className="container mx-auto px-4 py-8 sm:py-10">
        <Breadcrumbs
          items={[
            { name: "Projects", path: "/projects" },
            { name: project.title, path: `/projects/${project.slug}` },
          ]}
        />

        {/* Hero */}
        <div className="mb-8 grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-center lg:gap-8">
          <div className="diy-placeholder relative aspect-video overflow-hidden rounded-none sm:rounded-2xl">
            {heroImage ? (
              <Image
                src={heroImage.url}
                alt={heroImage.alt || project.title}
                fill
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="object-cover"
                priority
              />
            ) : null}
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-[12px] font-semibold tracking-wide text-brand uppercase">
              {project.category || "DIY Project"}
            </span>
            <h1 className="font-heading text-2xl leading-tight font-bold text-ink sm:text-3xl lg:text-4xl">
              {project.title}
            </h1>
            {project.shortDesc && (
              <p className="max-w-xl text-[15px] leading-relaxed text-muted-foreground sm:text-base">
                {project.shortDesc}
              </p>
            )}
          </div>
        </div>

        {/* Main: What you need + sidebar total (desktop) / stacked (mobile) */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.6fr_1fr] lg:gap-6">
          <div>
            <h2 className="mb-3 font-heading text-lg font-bold text-ink sm:text-xl md:text-2xl">
              What you need
            </h2>

            {hasProducts ? (
              <div className="diy-card px-3.5 sm:px-4">
                {project.products.map((link, index) => (
                  <div
                    key={link.product.id}
                    className={`flex min-h-14 items-center gap-3 py-3 ${
                      index > 0 ? "border-t border-line" : ""
                    }`}
                  >
                    <div className="diy-placeholder relative h-10 w-10 shrink-0 overflow-hidden rounded-lg sm:h-12 sm:w-12">
                      {(() => {
                        const raw = link.product.images
                        const imgs = Array.isArray(raw)
                          ? (raw as { url?: string }[]).filter(
                              (i): i is { url: string } =>
                                Boolean(i && typeof i.url === "string"),
                            )
                          : []
                        return imgs[0] ? (
                          <Image
                            src={imgs[0].url}
                            alt={link.product.name}
                            fill
                            sizes="48px"
                            className="object-cover"
                          />
                        ) : null
                      })()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/products/${link.product.category.slug}/${link.product.slug}`}
                        className="text-[13px] font-semibold text-ink hover:text-brand sm:text-sm"
                      >
                        {link.product.name}
                      </Link>
                      <p className="text-[12px] text-muted-foreground">
                        Qty {link.quantity}
                        {link.product.unit ? ` (${link.product.unit})` : ""}
                        {!link.isRequired ? " · Recommended" : ""}
                      </p>
                    </div>
                    <b className="shrink-0 text-[13px] text-ink">
                      {link.product.priceCents
                        ? formatKsh(link.product.priceCents)
                        : "On request"}
                    </b>
                  </div>
                ))}
                {total && (
                  <div className="flex min-h-14 items-center justify-between gap-3 border-t border-line py-3">
                    <b className="text-sm text-ink">Total</b>
                    <b className="font-heading text-base text-ink sm:text-lg">
                      {total}
                    </b>
                  </div>
                )}
              </div>
            ) : (
              <div className="diy-card p-6">
                <p className="text-sm text-muted-foreground">
                  The product list for this project hasn&apos;t been published
                  yet. Tell us what you&apos;re building on WhatsApp and
                  we&apos;ll help you put a list together.
                </p>
              </div>
            )}

            {/* Mobile: primary CTA under list */}
            {hasProducts && (
              <div className="mt-3 lg:hidden">
                <AddProjectToQuote
                  project={{
                    id: project.id,
                    title: project.title,
                    products: project.products.map((link) => ({
                      id: link.product.id,
                      name: link.product.name,
                      categorySlug: link.product.category.slug,
                      slug: link.product.slug,
                      quantity: link.quantity,
                      unit: link.product.unit,
                      price: formatKsh(link.product.priceCents),
                      priceCents: link.product.priceCents,
                    })),
                  }}
                />
                <Link href="/quote" className="mt-2 block">
                  <span className="diy-btn w-full border-[1.5px] border-ink bg-transparent text-ink">
                    View quote
                  </span>
                </Link>
              </div>
            )}
          </div>

          {/* Desktop sticky summary */}
          <aside className="hidden lg:block">
            <div className="diy-card sticky top-24 flex flex-col gap-3 p-5">
              <h2 className="font-heading text-lg font-bold text-ink">
                Project total
              </h2>
              <div className="flex items-baseline justify-between">
                <span className="text-sm text-muted-foreground">
                  {project.products.length} part
                  {project.products.length === 1 ? "" : "s"}
                </span>
                <b className="font-heading text-xl text-ink sm:text-2xl">
                  {total || "On request"}
                </b>
              </div>

              {hasProducts ? (
                <AddProjectToQuote
                  project={{
                    id: project.id,
                    title: project.title,
                    products: project.products.map((link) => ({
                      id: link.product.id,
                      name: link.product.name,
                      categorySlug: link.product.category.slug,
                      slug: link.product.slug,
                      quantity: link.quantity,
                      unit: link.product.unit,
                      price: formatKsh(link.product.priceCents),
                      priceCents: link.product.priceCents,
                    })),
                  }}
                />
              ) : (
                <a
                  href={getWhatsAppBaseLink()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="diy-btn w-full bg-cta text-cta-foreground"
                >
                  Ask on WhatsApp
                </a>
              )}

              <a
                href="/assistant"
                className="diy-btn w-full border-[1.5px] border-ink bg-transparent text-ink"
              >
                Ask the assistant to change this build
              </a>
            </div>
          </aside>
        </div>

        {/* Overview */}
        {project.description && (
          <section className="mt-10 lg:mt-14">
            <h2 className="mb-3 font-heading text-lg font-bold text-ink sm:text-xl md:text-2xl">
              Overview
            </h2>
            <p className="max-w-3xl whitespace-pre-line text-[15px] leading-relaxed text-muted-foreground">
              {project.description}
            </p>
          </section>
        )}

        {/* Build steps */}
        {steps.length > 0 && (
          <section className="mt-10 lg:mt-14">
            <h2 className="mb-3 font-heading text-lg font-bold text-ink sm:text-xl md:text-2xl">
              Build steps
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
              {steps.map((step, index) => (
                <div
                  key={`${step.title}-${index}`}
                  className="diy-card flex gap-3 p-3.5 sm:gap-4 sm:p-4"
                >
                  <span
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-secondary font-heading text-sm font-bold text-white sm:h-8 sm:w-8"
                    aria-hidden="true"
                  >
                    {index + 1}
                  </span>
                  <div>
                    <b className="text-sm text-ink">{step.title}</b>
                    <p className="mt-1 text-[13px] leading-relaxed whitespace-pre-line text-muted-foreground">
                      {step.body}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Gallery */}
        {galleryImages.length > 0 && (
          <section className="mt-10 lg:mt-14">
            <h2 className="mb-3 font-heading text-lg font-bold text-ink sm:text-xl md:text-2xl">
              Project images
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
              {galleryImages.map((image, index) => (
                <div
                  key={`${image.url}-${index}`}
                  className="diy-placeholder relative aspect-video overflow-hidden rounded-none sm:rounded-xl"
                >
                  <Image
                    src={image.url}
                    alt={image.alt || `${project.title} image ${index + 1}`}
                    fill
                    sizes="(min-width: 640px) 50vw, 100vw"
                    className="object-cover"
                    loading="lazy"
                  />
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Green assistant CTA */}
        <section className="mt-10 rounded-2xl bg-secondary p-5 text-white sm:p-6 lg:mt-14">
          <h2 className="font-heading text-lg font-bold sm:text-xl">
            Want to change this build?
          </h2>
          <p className="mt-1.5 max-w-lg text-[13px] leading-relaxed text-[#D8EBE3] sm:text-sm">
            Ask the assistant to swap parts, add a buzzer or run it on
            batteries — or message us on WhatsApp if you prefer a person.
          </p>
          <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
            <Link
              href="/assistant"
              className="diy-btn bg-cta text-cta-foreground sm:inline-flex sm:px-6"
            >
              Ask the assistant
            </Link>
            <a
              href={getWhatsAppBaseLink()}
              target="_blank"
              rel="noopener noreferrer"
              className="diy-btn border-[1.5px] border-white/40 bg-transparent text-white sm:inline-flex sm:px-6"
            >
              Ask on WhatsApp
            </a>
          </div>
        </section>

        {/* Empty placeholder */}
        {!heroImage && !project.description && steps.length === 0 && (
          <div className="diy-card mt-8 p-8 text-center">
            <p className="text-muted-foreground">
              The full description, steps and images for this project are being
              added.
            </p>
          </div>
        )}

        {/* Related projects */}
        {relatedProjects.length > 0 && (
          <section className="mt-10 lg:mt-14" aria-label="Related projects">
            <h2 className="mb-3 font-heading text-lg font-bold text-ink sm:text-xl md:text-2xl">
              Related projects
            </h2>
            <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3">
              {relatedProjects.map((related) => (
                <ProjectCard key={related.id} project={related} />
              ))}
            </div>
          </section>
        )}
      </div>

      <QuoteBar />
    </div>
  )
}
