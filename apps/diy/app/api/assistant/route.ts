import { NextResponse } from "next/server"
import {
  getProjectBySlug,
  parseProjectSteps,
  searchProjects,
} from "@/lib/projects"
import { searchProducts } from "@/lib/products"
import {
  assistantTokens,
  isValidAssistantQuery,
  pickBestProject,
} from "@/lib/assistant"

export const runtime = "nodejs"

type ProductPayload = {
  id: string
  name: string
  slug: string
  unit: string | null
  priceCents: number
  image: string | null
  category: { name: string; slug: string }
  quantity?: number
}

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

function errorResponse(error: string, status: number): NextResponse {
  return NextResponse.json({ success: false, error }, { status })
}

/**
 * Public catalog lookup for the Project Assistant.
 * GET /api/assistant?q=<description>
 *
 * Match order: project guide → product search → "none" (the client
 * offers a WhatsApp handoff). Read-only public data, no auth.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const query = (searchParams.get("q") ?? "").trim()

  if (!isValidAssistantQuery(query)) {
    return errorResponse(
      "Describe what you want to build (2–300 characters).",
      400,
    )
  }

  const tokens = assistantTokens(query)

  if (tokens.length > 0) {
    const candidates = await searchProjects(query, 5)
    const best = pickBestProject(candidates, tokens, query)

    if (best) {
      const project = await getProjectBySlug(best.slug)
      if (project && project.products.length > 0) {
        return NextResponse.json({
          success: true,
          type: "project",
          project: {
            id: project.id,
            title: project.title,
            slug: project.slug,
            category: project.category,
            shortDesc: project.shortDesc,
            steps: parseProjectSteps(project.steps),
            products: project.products.map((link): ProductPayload => ({
              id: link.product.id,
              name: link.product.name,
              slug: link.product.slug,
              unit: link.product.unit,
              priceCents: link.product.priceCents,
              image: firstImageUrl(link.product.images),
              category: link.product.category,
              quantity: link.quantity,
            })),
          },
        })
      }
    }

    const products = await searchProducts(query, 6)
    if (products.length > 0) {
      return NextResponse.json({
        success: true,
        type: "products",
        products: products.map(
          (product): ProductPayload => ({
            id: product.id,
            name: product.name,
            slug: product.slug,
            unit: product.unit,
            priceCents: product.priceCents,
            image: firstImageUrl(product.images),
            category: product.category,
          }),
        ),
      })
    }
  }

  return NextResponse.json({ success: true, type: "none", query })
}
