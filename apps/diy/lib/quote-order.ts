import { randomBytes } from "node:crypto"
import { prisma } from "@/lib/db"
import { VAT_RATE } from "@/lib/money"
import {
  type QuoteOrderDetails,
  type QuoteOrderItemLine,
  type QuoteOrderLeadInput,
  type QuoteOrderItemInput,
  type ValidatedQuoteOrder,
} from "@/lib/quote-order-shared"

/**
 * Server-side quote-order persistence. Client-safe types, validators
 * and message builders live in `lib/quote-order-shared.ts` (this file
 * re-exports them for server callers).
 */
export * from "./quote-order-shared"

function generateReference(): string {
  return `Q-${randomBytes(4).toString("hex").toUpperCase().slice(0, 6)}`
}

async function createReference(): Promise<string> {
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const reference = generateReference()
    const existing = await prisma.diyQuoteOrder.findUnique({
      where: { reference },
      select: { id: true },
    })
    if (!existing) return reference
  }
  throw new Error("Could not allocate a quote reference.")
}

export async function buildValidatedQuoteOrder(
  lead: QuoteOrderLeadInput,
  itemInputs: QuoteOrderItemInput[],
  details: QuoteOrderDetails,
): Promise<ValidatedQuoteOrder> {
  const productIds = itemInputs.map((item) => item.productId)
  const products = await prisma.diyProduct.findMany({
    where: { id: { in: productIds } },
    select: {
      id: true,
      name: true,
      slug: true,
      priceCents: true,
      unit: true,
      isActive: true,
      category: { select: { slug: true } },
    },
  })

  const byId = new Map(products.map((product) => [product.id, product]))
  const missing = itemInputs
    .filter((item) => {
      const product = byId.get(item.productId)
      return !product || !product.isActive
    })
    .map((item) => item.productId)

  if (missing.length > 0) {
    return Promise.reject({
      fieldErrors: {
        items: "Some products in your quote are no longer available. Refresh and try again.",
      },
      missingIds: missing,
    })
  }

  const items: QuoteOrderItemLine[] = itemInputs.map((input) => {
    const product = byId.get(input.productId)!
    // No real price (0 or negative) is stored as null so every downstream
    // message/display shows "price on quotation" instead of "KSh 0".
    const unitPriceCents = product.priceCents > 0 ? product.priceCents : null
    const lineTotalCents =
      unitPriceCents === null ? null : unitPriceCents * input.quantity
    return {
      productId: product.id,
      name: product.name,
      slug: product.slug,
      categorySlug: product.category.slug,
      quantity: input.quantity,
      unit: product.unit,
      unitPriceCents,
      lineTotalCents,
      sourceProject: input.sourceProject ?? null,
    }
  })

  const subtotalCents = items.reduce(
    (sum, item) => sum + (item.lineTotalCents ?? 0),
    0,
  )
  const taxCents = Math.round(subtotalCents * VAT_RATE)
  const totalCents = subtotalCents + taxCents
  const itemCount = items.length
  const unitCount = items.reduce((sum, item) => sum + item.quantity, 0)
  const reference = await createReference()

  return {
    reference,
    name: lead.name,
    address: lead.address,
    phone: lead.phone,
    notes: lead.notes ?? null,
    details,
    items,
    itemCount,
    unitCount,
    subtotalCents,
    taxCents,
    totalCents,
  }
}
