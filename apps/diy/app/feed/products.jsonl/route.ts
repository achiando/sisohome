/**
 * Hosted product feed (JSONL) for OpenAI Commerce delivery.
 * Spec: https://developers.openai.com/commerce/specs/file-upload/products
 */

import { prisma } from "@/lib/db"
import { buildJsonl, toFeedRow } from "@/lib/feed"

export const revalidate = 3600

export async function GET() {
  const products = await prisma.diyProduct.findMany({
    where: { isActive: true, priceCents: { gt: 0 } },
    select: {
      slug: true,
      name: true,
      brand: true,
      shortDesc: true,
      description: true,
      priceCents: true,
      stockQty: true,
      images: true,
      category: { select: { slug: true, name: true } },
    },
    orderBy: { sortOrder: "asc" },
  })

  const rows = products.flatMap((product) => {
    const row = toFeedRow(product)
    return row ? [row] : []
  })

  return new Response(buildJsonl(rows), {
    headers: {
      "content-type": "application/x-ndjson; charset=utf-8",
      "cache-control": "public, max-age=3600, s-maxage=3600",
    },
  })
}
