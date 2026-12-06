"use client"

import Link from "next/link"
import { ArrowLeft, MessageCircle, Printer } from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import type { OrderDocumentKind } from "@/lib/order-documents"

const KIND_LABELS: Record<OrderDocumentKind, string> = {
  quotation: "Quotation",
  invoice: "Invoice",
  receipt: "Receipt",
  "delivery-note": "Delivery note",
}

/** Screen-only toolbar: print / WhatsApp / back. Hidden in print. */
export function DocumentPrintBar({
  orderId,
  kind,
  whatsappHref,
}: {
  orderId: string
  kind: OrderDocumentKind
  whatsappHref: string | null
}) {
  return (
    <div
      className="no-print sticky top-0 z-20 -mx-4 flex flex-wrap items-center justify-between gap-3 border-b border-border bg-background/95 px-4 py-3 backdrop-blur sm:-mx-8 sm:px-8"
      data-print-hide
    >
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" asChild>
          <Link href={`/admin/quote-orders/${orderId}`}>
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Order
          </Link>
        </Button>
        <span className="text-sm font-medium text-muted-foreground">
          {KIND_LABELS[kind]}
        </span>
      </div>
      <div className="flex flex-wrap gap-2">
        {whatsappHref ? (
          <Button variant="outline" size="sm" asChild>
            <a href={whatsappHref} target="_blank" rel="noreferrer">
              <MessageCircle className="h-4 w-4" aria-hidden />
              WhatsApp
            </a>
          </Button>
        ) : null}
        <Button
          size="sm"
          className="bg-brand text-white hover:bg-brand/90"
          onClick={() => window.print()}
          leftIcon={Printer}
        >
          Print / PDF
        </Button>
      </div>
    </div>
  )
}
