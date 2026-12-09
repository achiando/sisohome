import { formatKsh } from "@/lib/money"
import { cleanText } from "@/lib/validate"
import {
  QUOTE_ORDER_STATUSES,
  isQuoteOrderStatus,
  quoteStatusLabel,
  QUOTE_ORDER_STATUS_LABELS,
  QUOTE_ORDER_STATUS_FLOW,
  type QuoteOrderStatus,
} from "@/lib/quote-order-status"

/**
 * Client-safe quote-order pieces: types, constants, validators and
 * message builders. No Prisma / node imports — safe to bundle in the
 * browser (quote-lead-form, assistant). Server-only persistence lives
 * in `lib/quote-order.ts`, which re-exports everything from here.
 */

export {
  QUOTE_ORDER_STATUSES,
  isQuoteOrderStatus,
  quoteStatusLabel,
  QUOTE_ORDER_STATUS_LABELS,
  QUOTE_ORDER_STATUS_FLOW,
}
export type { QuoteOrderStatus }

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

export type QuoteFor = "individual" | "company" | "institution"
/** Company and institution both use organisation/eTIMS detail fields. */
export function isOrgQuoteFor(value: QuoteFor): boolean {
  return value === "company" || value === "institution"
}
export type QuoteOrgType = "Company" | "School or college" | "NGO" | "Government"
export type QuoteDeliveryMethod = "collect" | "delivery"

export const QUOTE_ORG_TYPES: readonly QuoteOrgType[] = [
  "Company",
  "School or college",
  "NGO",
  "Government",
] as const

/** Optional lead extras stored on DiyQuoteOrder.details (Json). */
export interface QuoteOrderDetails {
  quoteFor: QuoteFor
  email: string | null
  companyName: string | null
  kraPin: string | null
  orgType: QuoteOrgType | null
  businessEmail: string | null
  lpoNumber: string | null
  needPdf: boolean
  deliveryMethod: QuoteDeliveryMethod
  receivingTown: string | null
  receiverPhone: string | null
}

export interface QuoteOrderLeadInput {
  name: string
  address: string
  phone: string
  notes?: string | null
  /** Explicit consent to save the quote details (DPA 2019 s.29/32 proof). */
  consent: boolean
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
  details: QuoteOrderDetails
  items: QuoteOrderItemLine[]
  itemCount: number
  unitCount: number
  subtotalCents: number
  taxCents: number
  totalCents: number
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MAX_ITEMS = 100
const MAX_QUANTITY = 9999

function phoneDigits(value: string): string {
  return value.replace(/\D/g, "")
}

function asRecord(raw: unknown): Record<string, unknown> {
  return raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {}
}

/**
 * Validate audience / eTIMS / delivery extras.
 * Always returns a details object on success (nulls for unused fields).
 */
export function validateQuoteDetails(
  raw: unknown,
  lead: QuoteOrderLeadInput,
): QuoteOrderDetails | { fieldErrors: Record<string, string> } {
  const fieldErrors: Record<string, string> = {}
  const body = asRecord(raw)

  const quoteForRaw = cleanText(body.quoteFor) || "individual"
  const quoteFor: QuoteFor =
    quoteForRaw === "company" || quoteForRaw === "institution" || quoteForRaw === "individual"
      ? (quoteForRaw as QuoteFor)
      : ("individual" as QuoteFor)
  if (quoteForRaw !== "company" && quoteForRaw !== "institution" && quoteForRaw !== "individual") {
    fieldErrors.quoteFor = "Choose who this quote is for."
  }

  const email = cleanText(body.email)
  if (email && !EMAIL_PATTERN.test(email)) {
    fieldErrors.email = "Enter a valid email address."
  }
  if (email.length > 200) {
    fieldErrors.email = "Email is too long."
  }

  const companyName = cleanText(body.companyName)
  const kraPin = cleanText(body.kraPin)
  const orgTypeRaw = cleanText(body.orgType)
  const businessEmail = cleanText(body.businessEmail)
  const lpoNumber = cleanText(body.lpoNumber)
  const needPdf = body.needPdf === true || body.needPdf === "true"
  const deliveryRaw = cleanText(body.deliveryMethod) || "delivery"
  const deliveryMethod: QuoteDeliveryMethod =
    deliveryRaw === "collect" ? "collect" : deliveryRaw === "delivery" ? "delivery" : null as never
  if (deliveryMethod !== "collect" && deliveryMethod !== "delivery") {
    fieldErrors.deliveryMethod = "Choose collection or delivery."
  }

  const receivingTown = cleanText(body.receivingTown)
  const receiverPhone = cleanText(body.receiverPhone)

  const orgType = (QUOTE_ORG_TYPES as readonly string[]).includes(orgTypeRaw)
    ? (orgTypeRaw as QuoteOrgType)
    : null

  const orgFlag = isOrgQuoteFor(quoteFor)
  if (orgFlag) {
    if (companyName.length < 2) {
      fieldErrors.companyName = "Enter the registered business name."
    } else if (companyName.length > 200) {
      fieldErrors.companyName = "Business name is too long."
    }

    if (kraPin.length < 5 || kraPin.length > 20) {
      fieldErrors.kraPin = "Enter a valid KRA PIN (e.g. P000000000X)."
    }

    if (!orgType) {
      fieldErrors.orgType = "Choose an organisation type."
    }

    if (!businessEmail || !EMAIL_PATTERN.test(businessEmail)) {
      fieldErrors.businessEmail = "Enter a valid business email for the invoice."
    } else if (businessEmail.length > 200) {
      fieldErrors.businessEmail = "Email is too long."
    }

    if (lpoNumber.length > 100) {
      fieldErrors.lpoNumber = "LPO number is too long."
    }

    // Organisation always needs a town / physical address on the lead.
    if (lead.address.length < 5) {
      fieldErrors.address = "Enter the town / physical address."
    }
  }

  if (deliveryMethod === "delivery") {
    if (receivingTown.length < 2) {
      fieldErrors.receivingTown = "Enter the receiving town / county."
    } else if (receivingTown.length > 200) {
      fieldErrors.receivingTown = "Receiving town is too long."
    }

    const receiverDigits = phoneDigits(receiverPhone)
    if (receiverDigits.length < 9 || receiverDigits.length > 15) {
      fieldErrors.receiverPhone = "Enter a valid receiver phone number."
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors }
  }

  return {
    quoteFor,
    email: email || null,
    companyName: orgFlag ? companyName : null,
    kraPin: orgFlag ? kraPin.toUpperCase() : null,
    orgType: orgFlag ? orgType : null,
    businessEmail: orgFlag ? businessEmail : null,
    lpoNumber: orgFlag && lpoNumber ? lpoNumber : null,
    needPdf: orgFlag ? needPdf : false,
    deliveryMethod,
    receivingTown: deliveryMethod === "delivery" ? receivingTown : null,
    receiverPhone: deliveryMethod === "delivery" ? receiverPhone : null,
  }
}

export function validateQuoteLead(
  raw: unknown,
): QuoteOrderLeadInput | { fieldErrors: Record<string, string> } {
  const fieldErrors: Record<string, string> = {}
  const body = asRecord(raw)

  const name = cleanText(body.name)
  const address = cleanText(body.address)
  const phone = cleanText(body.phone)
  const notes = cleanText(body.notes)

  if (name.length < 2) {
    fieldErrors.name = "Enter your name."
  } else if (name.length > 120) {
    fieldErrors.name = "Name is too long."
  }

  // Address may be auto-filled for "collect from shop"; still require ≥5 chars
  // when the client sends a real address (company town, delivery receiving town).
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

  if (body.consent !== true && body.consent !== "true") {
    fieldErrors.consent =
      "Tick the consent box so we can save your details and prepare the quote."
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors }
  }

  return { name, address, phone, notes: notes || null, consent: true }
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

function detailsBlock(details: QuoteOrderDetails): string {
  const forLabel =
    details.quoteFor === "company"
      ? "Company"
      : details.quoteFor === "institution"
        ? "Institution"
        : "Individual"
  const lines: string[] = [`Quote for: ${forLabel}`]
  if (details.email) lines.push(`Email: ${details.email}`)
  lines.push(
    `Delivery: ${details.deliveryMethod === "collect" ? "Collect from shop" : "Countrywide delivery"}`,
  )
  if (details.deliveryMethod === "delivery" && details.receivingTown) {
    lines.push(`Receiving town: ${details.receivingTown}`)
  }
  if (details.deliveryMethod === "delivery" && details.receiverPhone) {
    lines.push(`Receiver phone: ${details.receiverPhone}`)
  }
  if (isOrgQuoteFor(details.quoteFor)) {
    lines.push("")
    lines.push("eTIMS")
    if (details.companyName) lines.push(`Business: ${details.companyName}`)
    if (details.kraPin) lines.push(`KRA PIN: ${details.kraPin}`)
    if (details.orgType) lines.push(`Organisation type: ${details.orgType}`)
    if (details.businessEmail) lines.push(`Invoice email: ${details.businessEmail}`)
    if (details.lpoNumber) lines.push(`LPO: ${details.lpoNumber}`)
    lines.push(`Formal quotation PDF: ${details.needPdf ? "Yes" : "No"}`)
  }
  return lines.join("\n")
}

export function buildQuoteOrderWhatsAppMessage(order: {
  reference: string
  name: string
  address: string
  phone: string
  notes: string | null
  details: QuoteOrderDetails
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
${detailsBlock(order.details)}
Products
${productLines.join("\n")}

Subtotal: ${order.subtotalCents > 0 ? formatKsh(order.subtotalCents) : "on request"}
VAT (16%): ${order.subtotalCents > 0 ? formatKsh(order.taxCents) : "on request"}
Total: ${order.subtotalCents > 0 ? formatKsh(order.totalCents) : "on request"}

Shipment not included until confirmed.

Thank you.`
}

export function buildWhatsAppUrl(message: string): string {
  const phoneNumber = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "254XXXXXXXXXX"
  return `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`
}

/** Mailto for the secondary "Email me the quote" action. */
export function buildQuoteOrderMailto(order: {
  reference: string
  name: string
  phone: string
  email?: string | null
  items: QuoteOrderItemLine[]
  subtotalCents: number
}): string {
  const productLines = order.items.map(
    (item, index) =>
      `${index + 1}. ${item.name} — Qty ${item.quantity}${
        item.unitPriceCents !== null ? ` — ${formatKsh(item.lineTotalCents)}` : ""
      }`,
  )
  const subject = `Quote request ${order.reference}`
  const body = [
    `Hello Abilahome Electronics,`,
    ``,
    `Please send a quotation for (Ref: ${order.reference}):`,
    ``,
    `Name: ${order.name}`,
    `Phone: ${order.phone}`,
    order.email ? `Email: ${order.email}` : null,
    ``,
    `Products`,
    ...productLines,
    ``,
    `Estimated subtotal: ${
      order.subtotalCents > 0 ? formatKsh(order.subtotalCents) : "on request"
    }`,
    ``,
    `Thank you.`,
  ]
    .filter((line) => line !== null)
    .join("\n")

  return `mailto:info@abilahome.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}
