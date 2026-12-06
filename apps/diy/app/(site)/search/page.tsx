import type { Metadata } from "next"
import Link from "next/link"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { getAllCategories, searchCategories } from "@/lib/products"
import { searchProjects, type ProjectListItem } from "@/lib/projects"
import { searchProductsRanked, type ProductHit } from "@/lib/search-index"
import { ProductCard } from "@/components/product-card"
import { ProjectCard } from "@/components/project-card"
import { SearchBox } from "@/components/search-box"

export const metadata: Metadata = {
  title: "Search",
  description:
    "Search Abilahome Electronics products by name, specification or value — plus projects and categories.",
  robots: { index: false },
}

const EXAMPLE_QUERIES = ["HC-SR04", "10k resistor", "ESP8266", "DHT11", "100nF"]

interface SearchPageProps {
  searchParams: Promise<{ q?: string }>
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const { q } = await searchParams
  const query = (q ?? "").trim()

  const popularCategories = await getAllCategories()

  let products: ProductHit[] = []
  let productTotal = 0
  let projects: ProjectListItem[] = []
  let categories: Awaited<ReturnType<typeof searchCategories>> = []

  if (query) {
    const [ranked, projectResults, categoryResults] = await Promise.all([
      searchProductsRanked(query, 48),
      searchProjects(query, 12),
      searchCategories(query, 12),
    ])
    products = ranked.results
    productTotal = ranked.total
    projects = projectResults
    categories = categoryResults
  }

  const hasResults =
    products.length > 0 || projects.length > 0 || categories.length > 0

  return (
    <div className="container mx-auto px-4 py-12">
      <div className="mb-8 max-w-2xl">
        <h1 className="text-4xl font-bold mb-4">Search</h1>
        <p className="text-muted-foreground">
          Search across products, projects and categories — including
          specifications like voltage, tolerance and pack size.
        </p>
      </div>

      <SearchBox
        key={query}
        initialQuery={query}
        className="mb-10 max-w-xl"
        inputClassName="h-12"
        placeholder='Try "HC-SR04", "10k resistor 50v", "100nF"...'
      />

      {query && !hasResults && (
        <div className="bg-muted/50 rounded-2xl p-8">
          <p className="text-muted-foreground mb-4">
            No products, projects or categories matched &ldquo;{query}&rdquo;.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/products">
              <Button variant="outline" size="sm">Browse Products</Button>
            </Link>
            <Link href="/projects">
              <Button variant="outline" size="sm">Browse Projects</Button>
            </Link>
          </div>
        </div>
      )}

      {hasResults && (
        <div className="space-y-12">
          {categories.length > 0 && (
            <section>
              <h2 className="text-2xl font-semibold mb-4">Categories</h2>
              <div className="flex flex-wrap gap-2">
                {categories.map((category) => (
                  <Link key={category.id} href={`/products/${category.slug}`}>
                    <Badge variant="neutral" size="lg" shape="pill" className="cursor-pointer hover:opacity-85">
                      {category.name}
                    </Badge>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {products.length > 0 && (
            <section>
              <h2 className="text-2xl font-semibold mb-4">
                Products{" "}
                <span className="text-muted-foreground">({productTotal})</span>
              </h2>
              {productTotal > products.length && (
                <p className="mb-4 text-sm text-muted-foreground">
                  Showing the top {products.length} of {productTotal} matches.
                </p>
              )}
              <div className="grid grid-cols-2 gap-3 md:gap-6 lg:grid-cols-3">
                {products.map((hit) => (
                  <ProductCard
                    key={hit.product.id}
                    product={hit.product}
                    matchReasons={hit.reasons}
                  />
                ))}
              </div>
            </section>
          )}

          {projects.length > 0 && (
            <section>
              <h2 className="text-2xl font-semibold mb-4">
                Projects <span className="text-muted-foreground">({projects.length})</span>
              </h2>
              <div className="grid grid-cols-2 gap-3 md:gap-6 lg:grid-cols-3">
                {projects.map((project) => (
                  <ProjectCard key={project.id} project={project} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {!query && (
        <div className="space-y-8">
          <div>
            <h2 className="text-lg font-semibold mb-3">Popular searches</h2>
            <div className="flex flex-wrap gap-2">
              {EXAMPLE_QUERIES.map((example) => (
                <Link key={example} href={`/search?q=${encodeURIComponent(example)}`}>
                  <Badge variant="neutral" size="lg" shape="pill" className="cursor-pointer hover:opacity-85">
                    {example}
                  </Badge>
                </Link>
              ))}
            </div>
          </div>
          <div>
            <h2 className="text-lg font-semibold mb-3">Browse by category</h2>
            <div className="flex flex-wrap gap-2">
              {popularCategories.map((category) => (
                <Link key={category.id} href={`/products/${category.slug}`}>
                  <Badge variant="neutral" size="lg" shape="pill" className="cursor-pointer hover:opacity-85">
                    {category.name}
                  </Badge>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
