import { randomBytes } from "node:crypto"
import { prisma } from "@/lib/db"
import { formatKsh, VAT_RATE } from "@/lib/money"
import { cleanText } from "@/lib/validate"

export const QUOTE_ORDER_STATUSES = [
  "NEW",
  "CONTACTED",
  "QUOTED",
  "CONVERTED",
  "CLOSED",
] as const

export type QuoteOrderStatus = (typeof QUOTE_ORDER_STATUSES)[number]

export interface QuoteOrderItemLine {
  productId: string
  name: string
  slug: string
  categorySlug: string
  quantity: number
  unit: string | null
  unitPriceCents: number | null
  lineTotalCents: number | null
  sourceProject: string | null
}

export interface QuoteOrderLeadInput {
  name: string
  address: string
  phone: string
  notes?: string | null
}

export interface QuoteOrderItemInput {
  productId: string
  quantity: number
  sourceProject?: string | null
}

export interface ValidatedQuoteOrder {
  reference: string
  name: string
  address: string
  phone: string
  notes: string | null
  items: QuoteOrderItemLine[]
  itemCount: number
  unitCount: number
  subtotalCents: number
  taxCents: number
  totalCents: number
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const MAX_ITEMS = 100
const MAX_QUANTITY = 9999

function phoneDigits(value: string): string {
  return value.replace(/\D/g, "")
}

function generateReference(): string {
  return `Q-${randomBytes(4).toString("hex").toUpperCase().slice(0, 6)}`
}

export function validateQuoteLead(
  raw: unknown,
): QuoteOrderLeadInput | { fieldErrors: Record<string, string> } {
  const fieldErrors: Record<string, string> = {}
  const body = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {}

  const name = cleanText(body.name)
  const address = cleanText(body.address)
  const phone = cleanText(body.phone)
  const notes = cleanText(body.notes)

  if (name.length < 2) {
    fieldErrors.name = "Enter your name."
  } else if (name.length > 120) {
    fieldErrors.name = "Name is too long."
  }

  if (address.length < 5) {
    fieldErrors.address = "Enter a delivery or collection address."
  } else if (address.length > 500) {
    fieldErrors.address = "Address is too long."
  }

  const digits = phoneDigits(phone)
  if (digits.length < 9 || digits.length > 15) {
    fieldErrors.phone = "Enter a valid phone number."
  }

  if (notes.length > 1000) {
    fieldErrors.notes = "Notes are too long."
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors }
  }

  return { name, address, phone, notes: notes || null }
}

export function parseQuoteItemInputs(
  raw: unknown,
): QuoteOrderItemInput[] | { fieldErrors: Record<string, string> } {
  if (!Array.isArray(raw) || raw.length === 0) {
    return { fieldErrors: { items: "Add at least one product to your quote." } }
  }
  if (raw.length > MAX_ITEMS) {
    return { fieldErrors: { items: "Too many lines in this quote." } }
  }

  const fieldErrors: Record<string, string> = {}
  const items: QuoteOrderItemInput[] = []
  const seen = new Set<string>()

  for (const entry of raw) {
    const item = entry && typeof entry === "object" ? (entry as Record<string, unknown>) : null
    if (!item) continue

    const productId = cleanText(item.productId)
    const quantity = Math.trunc(Number(item.quantity))
    const sourceProject = cleanText(item.sourceProject) || null

    if (!UUID_PATTERN.test(productId)) {
      fieldErrors.items = "Quote contains an invalid product. Refresh and try again."
      continue
    }
    if (!Number.isFinite(quantity) || quantity < 1 || quantity > MAX_QUANTITY) {
      fieldErrors.items = "Quantities must be whole numbers between 1 and 9999."
      continue
    }
    if (seen.has(productId)) {
      fieldErrors.items = "Each product can only appear once in the quote."
      continue
    }

    seen.add(productId)
    items.push({ productId, quantity, sourceProject })
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors }
  }
  if (items.length === 0) {
    return { fieldErrors: { items: "Add at least one product to your quote." } }
  }

  return items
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
    const unitPriceCents = product.priceCents
    const lineTotalCents = unitPriceCents * input.quantity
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
    items,
    itemCount,
    unitCount,
    subtotalCents,
    taxCents,
    totalCents,
  }
}

export function buildQuoteOrderWhatsAppMessage(order: {
  reference: string
  name: string
  address: string
  phone: string
  notes: string | null
  items: QuoteOrderItemLine[]
  subtotalCents: number
  taxCents: number
  totalCents: number
}): string {
  const productLines = order.items.map((item, index) => {
    const unitLabel = item.unit ? ` (${item.unit})` : ""
    const qty = `Qty: ${item.quantity}${unitLabel}`
    if (item.unitPriceCents === null || item.lineTotalCents === null) {
      const project = item.sourceProject ? ` · for ${item.sourceProject}` : ""
      return `${index + 1}. ${item.name}\n   ${qty} — price on quotation${project}`
    }
    const unitPrice = formatKsh(item.unitPriceCents) ?? ""
    const lineTotal = formatKsh(item.lineTotalCents) ?? ""
    const project = item.sourceProject ? ` · for ${item.sourceProject}` : ""
    return `${index + 1}. ${item.name}\n   ${qty} × ${unitPrice} = ${lineTotal}${project}`
  })

  const notesBlock = order.notes ? `\nNotes: ${order.notes}\n` : ""

  return `Hello Abilahome Electronics,

Please quote the following (Ref: ${order.reference}):

Customer
Name: ${order.name}
Address: ${order.address}
Phone: ${order.phone}
${notesBlock}
Products
${productLines.join("\n")}

Subtotal: ${formatKsh(order.subtotalCents)}
VAT (16%): ${formatKsh(order.taxCents)}
Total: ${formatKsh(order.totalCents)}

Shipment not included until confirmed.

Thank you.`
}

export function buildWhatsAppUrl(message: string): string {
  const phoneNumber = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "254XXXXXXXXXX"
  return `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`
}

export function isQuoteOrderStatus(value: string): value is QuoteOrderStatus {
  return (QUOTE_ORDER_STATUSES as readonly string[]).includes(value)
}
