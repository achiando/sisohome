import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { prisma } from "@/lib/db"
import {
  buildOrderDocument,
  isOrderDocumentAllowed,
  ORDER_DOCUMENT_KINDS,
  quotationWhatsAppHref,
  type OrderDocumentKind,
} from "@/lib/order-documents"
import { quoteStatusLabel } from "@/lib/quote-order-status"
import { OrderDocumentView } from "@/components/admin/order-document-view"

export const metadata: Metadata = {
  title: "Order document - Abilahome Electronics Admin",
  robots: { index: false, follow: false },
}

interface DocumentPageProps {
  params: Promise<{ id: string; kind: string }>
}

export default async function QuoteOrderDocumentPage({
  params,
}: DocumentPageProps) {
  const { id, kind } = await params
  if (!(ORDER_DOCUMENT_KINDS as readonly string[]).includes(kind)) notFound()
  const docKind = kind as OrderDocumentKind

  const [order, settings] = await Promise.all([
    prisma.diyQuoteOrder.findUnique({ where: { id } }),
    prisma.diySettings.findUnique({ where: { id: "default" } }),
  ])
  if (!order) notFound()
  if (!isOrderDocumentAllowed(docKind, order)) notFound()

  const document = buildOrderDocument(
    docKind,
    order,
    settings
      ? {
          shopAddress: settings.shopAddress,
          openingHours: settings.openingHours,
          paymentMethods: settings.paymentMethods,
        }
      : null,
    quoteStatusLabel(order.status),
  )

  const whatsappHref =
    docKind === "quotation"
      ? quotationWhatsAppHref({
          reference: order.reference,
          name: order.name,
          phone: order.phone,
          totalCents: order.totalCents,
          itemCount: order.itemCount,
        })
      : null

  return (
    <div className="pb-10">
      <OrderDocumentView
        document={document}
        orderId={order.id}
        whatsappHref={whatsappHref}
      />
    </div>
  )
}
