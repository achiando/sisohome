import { NextResponse } from "next/server"
import { searchProductsRanked } from "@/lib/search-index"
import { searchCategories } from "@/lib/products"
import { searchProjects } from "@/lib/projects"

export const runtime = "nodejs"

function firstImageUrl(raw: unknown): string | null {
  if (!Array.isArray(raw)) return null
  for (const entry of raw) {
    if (entry && typeof entry === "object") {
      const url = (entry as { url?: unknown }).url
      if (typeof url === "string" && url) return url
    }
  }
  return null
}

/**
 * Public suggestions endpoint for the header/search combobox.
 * GET /api/search?q=<query>
 *
 * Returns ranked products (spec-aware, unit-normalized), plus
 * categories and projects. Read-only public catalog data, no auth.
 * Under 2 characters returns an empty success so the dropdown can
 * close without an error.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const q = (searchParams.get("q") ?? "").trim().slice(0, 200)

  if (q.length < 2) {
    return NextResponse.json({
      success: true,
      query: q,
      products: [],
      categories: [],
      projects: [],
      totals: { products: 0, categories: 0, projects: 0 },
    })
  }

  const [ranked, categories, projects] = await Promise.all([
    searchProductsRanked(q, 8),
    searchCategories(q, 4),
    searchProjects(q, 3),
  ])

  return NextResponse.json({
    success: true,
    query: q,
    products: ranked.results.map((hit) => ({
      id: hit.product.id,
      name: hit.product.name,
      slug: hit.product.slug,
      category: hit.product.category,
      priceCents: hit.product.priceCents,
      unit: hit.product.unit,
      image: firstImageUrl(hit.product.images),
      score: hit.score,
      reasons: hit.reasons,
    })),
    categories: categories.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
    })),
    projects: projects.map((p) => ({
      title: p.title,
      slug: p.slug,
      shortDesc: p.shortDesc,
      category: p.category,
    })),
    totals: {
      products: ranked.total,
      categories: categories.length,
      projects: projects.length,
    },
  })
}
