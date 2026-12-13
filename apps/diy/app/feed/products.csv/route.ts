/**
 * Manual-upload product feed (CSV, RFC 4180) for OpenAI Commerce.
 * Spec: https://developers.openai.com/commerce/specs/file-upload/products
 */

import { prisma } from "@/lib/db"
import { buildCsv, toFeedRow } from "@/lib/feed"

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

  return new Response(buildCsv(rows), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "cache-control": "public, max-age=3600, s-maxage=3600",
    },
  })
}
