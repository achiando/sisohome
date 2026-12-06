import {
  getCompanyAddress,
  getCompanyEmail,
  getCompanyName,
  getCompanyKraPin,
  getCompanyPhone,
} from "@/lib/company"
import { formatKsh, VAT_RATE } from "@/lib/money"
import type { QuoteOrderDetails, QuoteOrderItemLine } from "@/lib/quote-order-shared"
import { paymentModeLabel, type PaymentMode } from "@/lib/payment-modes"

/**
 * Server-side builders for admin commercial documents:
 * Quotation · Tax invoice · Payment receipt · Delivery note.
 *
 * Document copy is structured, never fabricated: missing company KRA PIN
 * or shop address is omitted (or shows env placeholder), payment code is
 * optional, and eTIMS control numbers are not invented (no eTIMS integration).
 */

export const ORDER_DOCUMENT_KINDS = [
  "quotation",
  "invoice",
  "receipt",
  "delivery-note",
] as const

export type OrderDocumentKind = (typeof ORDER_DOCUMENT_KINDS)[number]

export type OrderDocumentMeta = {
  kind: OrderDocumentKind
  title: string
  number: string
  /** Short subtitle under the title (e.g. quote ref). */
  subtitle: string
  issuedLabel: string
  issuedAt: Date
  /** Quotation validity end date, when applicable. */
  validUntil: Date | null
  secondaryLabel: string | null
  secondaryValue: string | null
}

export type OrderDocumentCompany = {
  name: string
  address: string
  phone: string
  email: string
  kraPin: string | null
  openingHours: string | null
  paymentMethodsCopy: string | null
}

export type OrderDocumentCustomer = {
  name: string
  phone: string
  address: string
  email: string | null
  quoteForLabel: string
  companyName: string | null
  kraPin: string | null
  orgType: string | null
  lpoNumber: string | null
}

export type OrderDocumentDelivery = {
  methodLabel: string
  courierPartner: string | null
  waybillNumber: string | null
  receivingTown: string | null
  receiverPhone: string | null
  dispatchedAt: Date | null
}

export type OrderDocumentPayment = {
  isPaid: boolean
  paidAt: Date | null
  modeLabel: string
  paymentCode: string | null
  amountCents: number
  /** Quote reference used as payment reference on callouts. */
  reference: string
}

export type OrderDocumentLine = {
  index: number
  productId: string
  name: string
  sourceProject: string | null
  quantity: number
  unit: string | null
  unitPriceCents: number | null
  lineTotalCents: number | null
  packed: boolean
}

export type OrderDocumentTotals = {
  subtotalCents: number
  taxCents: number
  totalCents: number
  vatRatePercent: number
  subtotalLabel: string
  totalLabel: string
}

export type OrderDocumentPacking = {
  /** Lines marked packed. */
  packedCount: number
  /** Total line items. */
  lineCount: number
  /** productIds stored as packed (empty when none). */
  packedProductIds: string[]
  packingStarted: boolean
}

export type OrderDocument = {
  kind: OrderDocumentKind
  meta: OrderDocumentMeta
  company: OrderDocumentCompany
  customer: OrderDocumentCustomer
  delivery: OrderDocumentDelivery
  payment: OrderDocumentPayment
  lines: OrderDocumentLine[]
  totals: OrderDocumentTotals
  packing: OrderDocumentPacking
  quoteReference: string
  statusLabel: string
  /** Human notes shown in the callout (delivery note / receipt). */
  calloutTitle: string
  calloutBody: string
  calloutTone: "info" | "warning" | "success"
  footerNote: string
}

export interface OrderDocumentSourceOrder {
  reference: string
  name: string
  address: string
  phone: string
  notes: string | null
  status: string
  items: unknown
  details: unknown
  itemCount: number
  unitCount: number
  subtotalCents: number
  taxCents: number
  totalCents: number
  internalNotes: string | null
  waybillNumber: string | null
  courierPartner: string | null
  paidAt: Date | null
  dispatchedAt: Date | null
  paymentMode: string | null
  paymentCode: string | null
  packedItems: unknown
  createdAt: Date
  updatedAt: Date
}

export interface OrderDocumentSourceSettings {
  shopAddress: string | null
  openingHours: string | null
  paymentMethods: string | null
}

function parseItems(raw: unknown): QuoteOrderItemLine[] {
  if (!Array.isArray(raw)) return []
  return raw as QuoteOrderItemLine[]
}

function parseDetails(raw: unknown): QuoteOrderDetails | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null
  return raw as QuoteOrderDetails
}

function parsePackedIds(raw: unknown): string[] | null {
  if (!Array.isArray(raw)) return null
  return raw.filter((id): id is string => typeof id === "string" && id.length > 0)
}

function quoteForLabel(value: string | undefined): string {
  if (value === "company") return "Company"
  if (value === "institution") return "Institution"
  return "Individual"
}

function docSuffix(reference: string): string {
  return reference.replace(/^Q-/i, "")
}

export function documentNumberFor(
  kind: OrderDocumentKind,
  reference: string,
): string {
  const suffix = docSuffix(reference)
  switch (kind) {
    case "quotation":
      return reference
    case "invoice":
      return `INV-${suffix}`
    case "receipt":
      return `R-${suffix}`
    case "delivery-note":
      return `DN-${suffix}`
  }
}

export function isOrderDocumentAllowed(
  kind: OrderDocumentKind,
  order: Pick<OrderDocumentSourceOrder, "paidAt" | "status" | "itemCount">,
): boolean {
  if (order.itemCount <= 0) return false
  if (kind === "receipt") {
    return Boolean(order.paidAt) || order.status === "PAID" || order.status === "DISPATCHED" || order.status === "COMPLETED"
  }
  return true
}

export function buildOrderDocument(
  kind: OrderDocumentKind,
  order: OrderDocumentSourceOrder,
  settings: OrderDocumentSourceSettings | null,
  statusLabel: string,
): OrderDocument {
  const items = parseItems(order.items)
  const details = parseDetails(order.details)
  const packedIds = parsePackedIds(order.packedItems) ?? []
  const packedSet = new Set(packedIds)
  const isPaid = Boolean(order.paidAt)

  const companyAddress =
    settings?.shopAddress?.trim() || getCompanyAddress()
  const company: OrderDocumentCompany = {
    name: getCompanyName(),
    address: companyAddress,
    phone: getCompanyPhone(),
    email: getCompanyEmail(),
    kraPin: getCompanyKraPin(),
    openingHours: settings?.openingHours?.trim() || null,
    paymentMethodsCopy: settings?.paymentMethods?.trim() || null,
  }

  const customer: OrderDocumentCustomer = {
    name: order.name,
    phone: order.phone,
    address: order.address,
    email: details?.email ?? null,
    quoteForLabel: quoteForLabel(details?.quoteFor),
    companyName: details?.companyName ?? null,
    kraPin: details?.kraPin ?? null,
    orgType: details?.orgType ?? null,
    lpoNumber: details?.lpoNumber ?? null,
  }

  const delivery: OrderDocumentDelivery = {
    methodLabel:
      details?.deliveryMethod === "collect"
        ? "Collect from shop"
        : "Countrywide · prepaid",
    courierPartner: order.courierPartner,
    waybillNumber: order.waybillNumber,
    receivingTown: details?.receivingTown ?? null,
    receiverPhone: details?.receiverPhone ?? null,
    dispatchedAt: order.dispatchedAt,
  }

  const payment: OrderDocumentPayment = {
    isPaid,
    paidAt: order.paidAt,
    modeLabel: paymentModeLabel(order.paymentMode as PaymentMode | null),
    paymentCode: order.paymentCode?.trim() || null,
    amountCents: order.totalCents,
    reference: order.reference,
  }

  const lines: OrderDocumentLine[] = items.map((item, index) => ({
    index: index + 1,
    productId: item.productId,
    name: item.name,
    sourceProject: item.sourceProject,
    quantity: item.quantity,
    unit: item.unit,
    unitPriceCents: item.unitPriceCents,
    lineTotalCents: item.lineTotalCents,
    packed: packedSet.has(item.productId),
  }))

  const packedCount = lines.filter((line) => line.packed).length
  const packing: OrderDocumentPacking = {
    packedCount,
    lineCount: lines.length,
    packedProductIds: packedIds,
    packingStarted: order.packedItems != null,
  }

  const validUntil = new Date(order.createdAt)
  validUntil.setDate(validUntil.getDate() + 14)

  const issuedAt = (() => {
    switch (kind) {
      case "receipt":
        return order.paidAt ?? order.updatedAt
      case "invoice":
        return order.paidAt ?? order.updatedAt
      case "delivery-note":
        return order.dispatchedAt ?? order.updatedAt
      default:
        return order.createdAt
    }
  })()

  const meta: OrderDocumentMeta = (() => {
    const number = documentNumberFor(kind, order.reference)
    switch (kind) {
      case "quotation":
        return {
          kind,
          title: "Quotation",
          number,
          subtitle: `Quote ${order.reference}`,
          issuedLabel: "Date",
          issuedAt: order.createdAt,
          validUntil,
          secondaryLabel: "Valid until",
          secondaryValue: validUntil.toLocaleDateString("en-KE"),
        }
      case "invoice":
        return {
          kind,
          title: "Tax invoice",
          number,
          subtitle: `Quote ${order.reference}`,
          issuedLabel: "Date",
          issuedAt,
          validUntil: null,
          secondaryLabel: "Payment",
          secondaryValue: isPaid ? "Received" : "Due before dispatch",
        }
      case "receipt":
        return {
          kind,
          title: "Payment receipt",
          number,
          subtitle: `Quote ${order.reference}`,
          issuedLabel: "Date paid",
          issuedAt: order.paidAt ?? issuedAt,
          validUntil: null,
          secondaryLabel: "Method",
          secondaryValue: payment.modeLabel,
        }
      case "delivery-note":
        return {
          kind,
          title: "Delivery note",
          number,
          subtitle: `Quote ${order.reference}`,
          issuedLabel: "Prepared",
          issuedAt,
          validUntil: null,
          secondaryLabel: order.waybillNumber ? "Waybill" : "Status",
          secondaryValue: order.waybillNumber ?? statusLabel,
        }
    }
  })()

  const totals: OrderDocumentTotals = {
    subtotalCents: order.subtotalCents,
    taxCents: order.taxCents,
    totalCents: order.totalCents,
    vatRatePercent: Math.round(VAT_RATE * 100),
    subtotalLabel: "Subtotal",
    totalLabel: kind === "receipt" ? "Amount received" : kind === "invoice" ? "Amount due" : "Total to pay",
  }

  const { calloutTitle, calloutBody, calloutTone } = buildCallout(
    kind,
    isPaid,
    payment,
    packing,
    delivery,
  )

  const footerNote = buildFooterNote(kind, company)

  return {
    kind,
    meta,
    company,
    customer,
    delivery,
    payment,
    lines,
    totals,
    packing,
    quoteReference: order.reference,
    statusLabel,
    calloutTitle,
    calloutBody,
    calloutTone,
    footerNote,
  }
}

function buildCallout(
  kind: OrderDocumentKind,
  isPaid: boolean,
  payment: OrderDocumentPayment,
  packing: OrderDocumentPacking,
  delivery: OrderDocumentDelivery,
): { calloutTitle: string; calloutBody: string; calloutTone: OrderDocument["calloutTone"] } {
  const amount = formatKsh(payment.amountCents) ?? "—"
  const unpaidLines = "This order is not yet paid in full."

  if (kind === "receipt") {
    const method =
      payment.paymentCode
        ? `${payment.modeLabel} · ref ${payment.paymentCode}`
        : payment.modeLabel
    return {
      calloutTitle: "Paid in full",
      calloutBody: `Received ${amount} by ${method}. Balance: KSh 0.${delivery.courierPartner ? ` Dispatch with ${delivery.courierPartner}${delivery.waybillNumber ? ` (${delivery.waybillNumber})` : ""} once packed.` : ""}`,
      calloutTone: "success",
    }
  }

  if (kind === "invoice") {
    if (isPaid) {
      return {
        calloutTitle: "Payment received",
        calloutBody: `${amount} recorded${payment.paymentCode ? ` · ${payment.modeLabel} ref ${payment.paymentCode}` : payment.modeLabel !== "Not recorded" ? ` · ${payment.modeLabel}` : ""}. Retain this invoice for your records.`,
        calloutTone: "success",
      }
    }
    const invoiceNumber = documentNumberFor("invoice", payment.reference ?? "")
    return {
      calloutTitle: "Amount due",
      calloutBody: `${amount} is due before dispatch.${payment.modeLabel !== "Not recorded" ? ` Pay by ${payment.modeLabel}.` : ""} Use ${invoiceNumber} as your payment reference.`,
      calloutTone: "warning",
    }
  }

  if (kind === "quotation") {
    if (isPaid) {
      return {
        calloutTitle: "Payment already recorded",
        calloutBody: `${amount} received. A receipt is available for this order.`,
        calloutTone: "success",
      }
    }
    const methods =
      payment.modeLabel !== "Not recorded" ? payment.modeLabel : undefined
    return {
      calloutTitle: "Delivery orders are prepaid",
      calloutBody: `Pay ${amount}${methods ? ` by ${methods}` : ""} and send us your payment reference. We dispatch once payment is confirmed. Quote ${payment.reference} when paying.`,
      calloutTone: "info",
    }
  }

  // delivery-note
  const packedSummary =
    packing.packingStarted || packing.packedCount > 0
      ? `${packing.packedCount} of ${packing.lineCount} line${packing.lineCount === 1 ? "" : "s"} marked packed.`
      : `Packing not started — ${packing.lineCount} line${packing.lineCount === 1 ? "" : "s"} to pack.`

  if (!isPaid) {
    return {
      calloutTitle: "NOT PAID — do not hand over",
      calloutBody: `${unpaidLines} Amount due ${amount}. ${packedSummary} Confirm payment${payment.modeLabel !== "Not recorded" ? ` (${payment.modeLabel}${payment.paymentCode ? `, ref ${payment.paymentCode}` : ""})` : ""} before releasing the parcel to the customer or courier.`,
      calloutTone: "warning",
    }
  }

  return {
    calloutTitle: "Paid — ready once packed",
    calloutBody: `${amount} received${payment.paymentCode ? ` · ${payment.modeLabel} ref ${payment.paymentCode}` : payment.modeLabel !== "Not recorded" ? ` · ${payment.modeLabel}` : ""}. ${packedSummary}${delivery.waybillNumber ? ` Waybill ${delivery.waybillNumber}.` : ""}`,
    calloutTone: "success",
  }
}

function buildFooterNote(kind: OrderDocumentKind, company: OrderDocumentCompany): string {
  const thanks = `Thank you for shopping with ${company.name}.`
  const methods = company.paymentMethodsCopy
  switch (kind) {
    case "quotation":
      return methods
        ? `Pay by ${methods}. Prices include VAT at ${Math.round(VAT_RATE * 100)}% where applicable. ${thanks}`
        : `Prices include VAT at ${Math.round(VAT_RATE * 100)}% where applicable. ${thanks}`
    case "invoice":
      return `This is a commercial tax invoice prepared for the customer. eTIMS control numbers are not issued by this system.${methods ? ` Payment methods: ${methods}.` : ""} ${thanks}`
    case "receipt":
      return `Keep this receipt as proof of payment.${methods ? ` Other accepted methods: ${methods}.` : ""} ${thanks}`
    case "delivery-note":
      return `Hand this note with the parcel. Customer keeps a copy after signing.${company.openingHours ? ` Shop hours: ${company.openingHours}.` : ""} ${thanks}`
  }
}

/** WhatsApp deep-link for sharing a quotation summary from admin. */
export function quotationWhatsAppHref(order: {
  reference: string
  name: string
  phone: string
  totalCents: number
  itemCount: number
}): string {
  const total = formatKsh(order.totalCents) ?? ""
  const text = [
    `Hello ${order.name},`,
    `Your quotation ${order.reference} from ${getCompanyName()} is ready.`,
    `${order.itemCount} line${order.itemCount === 1 ? "" : "s"} · Total to pay ${total}.`,
    `VAT 16% included in the total. Delivery orders are prepaid.`,
    `We will confirm stock and courier details shortly.`,
  ].join("\n")
  const digits = order.phone.replace(/\D/g, "")
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
}
