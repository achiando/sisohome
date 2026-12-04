import Link from "next/link"
import type { Metadata } from "next"
import {
  getAllProjects,
  getFeaturedProjects,
  getProjectCategories,
  getProjectsByCategory,
  type ProjectListItem,
} from "@/lib/projects"
import { ProjectCard } from "@/components/project-card"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { QuoteBar } from "@/components/quote-bar"

interface ProjectsPageProps {
  searchParams: Promise<{ category?: string }>
}

export const revalidate = 60

export async function generateMetadata({ searchParams }: ProjectsPageProps): Promise<Metadata> {
  const { category } = await searchParams

  return {
    title: "Projects",
    description:
      "Practical DIY projects with the products you need, listed with quantities. Build, repair, automate and prototype — then request a quotation.",
    alternates: { canonical: "/projects" },
    robots: category ? { index: false } : undefined,
  }
}

export default async function ProjectsPage({ searchParams }: ProjectsPageProps) {
  const { category } = await searchParams
  const categories = await getProjectCategories()

  const activeCategory =
    category && categories.includes(category) ? category : undefined

  const featured = await getFeaturedProjects()
  const all = activeCategory ? await getProjectsByCategory(activeCategory) : await getAllProjects()

  const shown: ProjectListItem[] = activeCategory
    ? all
    : [...featured, ...all.filter((p) => !featured.some((f) => f.id === p.id))].slice(0, 50)

  return (
    <div className="container mx-auto px-4 py-8 sm:py-10">
      <Breadcrumbs items={[{ name: "Projects", path: "/projects" }]} />

      <div className="mb-6">
        <h1 className="font-heading text-2xl font-bold text-ink sm:text-3xl">
          Projects
        </h1>
        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
          Practical things you can build, repair or automate. Each project lists
          the products you need, with quantities, so you know exactly what to ask
          for.
        </p>
      </div>

      {categories.length > 0 && (
        <nav
          aria-label="Project categories"
          className="mb-8 flex flex-wrap gap-2"
        >
          <Link
            href="/projects"
            className={`diy-chip ${
              !activeCategory
                ? "border-ink bg-ink text-white"
                : "bg-white text-ink"
            }`}
          >
            All
          </Link>
          {categories.map((cat) => (
            <Link
              key={cat}
              href={`/projects?category=${encodeURIComponent(cat)}`}
              className={`diy-chip ${
                activeCategory === cat
                  ? "border-ink bg-ink text-white"
                  : "bg-white text-ink"
              }`}
            >
              {cat}
            </Link>
          ))}
        </nav>
      )}

      {shown.length > 0 ? (
        <div className="mb-12 grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3">
          {shown.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      ) : (
        <div className="diy-card mb-12 p-8 text-center">
          <p className="text-muted-foreground">
            {activeCategory
              ? "No published projects in this category yet"
              : "No projects published yet"}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            Tell us what you want to build and we&apos;ll help you get started.
          </p>
        </div>
      )}

      <div className="diy-card p-6 text-center sm:p-8">
        <h2 className="font-heading text-xl font-bold text-ink sm:text-2xl">
          Building One of These?
        </h2>
        <p className="mx-auto mb-5 max-w-md text-[15px] text-muted-foreground">
          Add the products you need to your quote and send it to us on WhatsApp
        </p>
        <Link
          href="/quote"
          className="diy-btn inline-flex bg-cta px-6 text-cta-foreground"
        >
          View Your Quote
        </Link>
      </div>

      <QuoteBar />
    </div>
  )
}
