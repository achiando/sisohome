import { NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import {
  buildQuoteOrderWhatsAppMessage,
  buildValidatedQuoteOrder,
  buildWhatsAppUrl,
  parseQuoteItemInputs,
  validateQuoteDetails,
  validateQuoteLead,
} from "@/lib/quote-order"

export const runtime = "nodejs"

function fieldErrorResponse(
  fieldErrors: Record<string, string>,
  status = 400,
): NextResponse {
  return NextResponse.json({ success: false, fieldErrors }, { status })
}

export async function POST(request: Request) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid request body." },
      { status: 400 },
    )
  }

  const raw = body && typeof body === "object" ? (body as Record<string, unknown>) : {}

  const lead = validateQuoteLead(raw)
  if ("fieldErrors" in lead) {
    return fieldErrorResponse(lead.fieldErrors)
  }

  const details = validateQuoteDetails(raw.details, lead)
  if ("fieldErrors" in details) {
    return fieldErrorResponse(details.fieldErrors)
  }

  const items = parseQuoteItemInputs(raw.items)
  if (!Array.isArray(items)) {
    return fieldErrorResponse(items.fieldErrors)
  }

  try {
    const order = await buildValidatedQuoteOrder(lead, items, details)

    const created = await prisma.diyQuoteOrder.create({
      data: {
        reference: order.reference,
        name: order.name,
        address: order.address,
        phone: order.phone,
        notes: order.notes,
        status: "NEW",
        items: JSON.parse(JSON.stringify(order.items)) as object,
        details: JSON.parse(JSON.stringify(order.details)) as object,
        itemCount: order.itemCount,
        unitCount: order.unitCount,
        subtotalCents: order.subtotalCents,
        taxCents: order.taxCents,
        totalCents: order.totalCents,
        source: "quote_page",
      },
      select: {
        id: true,
        reference: true,
        itemCount: true,
        unitCount: true,
        subtotalCents: true,
        taxCents: true,
        totalCents: true,
        status: true,
        createdAt: true,
      },
    })

    const whatsappUrl = buildWhatsAppUrl(
      buildQuoteOrderWhatsAppMessage({
        reference: created.reference,
        name: order.name,
        address: order.address,
        phone: order.phone,
        notes: order.notes,
        details: order.details,
        items: order.items,
        subtotalCents: created.subtotalCents,
        taxCents: created.taxCents,
        totalCents: created.totalCents,
      }),
    )

    return NextResponse.json({
      success: true,
      order: created,
      whatsappUrl,
      details: order.details,
    })
  } catch (error) {
    if (error && typeof error === "object" && "fieldErrors" in error) {
      const fieldErrors = (error as { fieldErrors: Record<string, string> }).fieldErrors
      return fieldErrorResponse(fieldErrors)
    }

    console.error("[quote-orders] create failed", error)
    return NextResponse.json(
      {
        success: false,
        error: "Could not save your quote. Nothing was sent on WhatsApp — please retry.",
      },
      { status: 500 },
    )
  }
}
