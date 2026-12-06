import type { Metadata } from "next"
import { Suspense } from "react"
import { prisma } from "@/lib/db"
import {
  QuoteOrdersList,
  type AdminQuoteOrderRow,
} from "./quote-orders-list"

export const metadata: Metadata = {
  title: "Orders - Abilahome Electronics Admin",
}

export default async function AdminQuoteOrdersPage() {
  const orders = await prisma.diyQuoteOrder.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    select: {
      id: true,
      reference: true,
      name: true,
      phone: true,
      address: true,
      status: true,
      itemCount: true,
      unitCount: true,
      totalCents: true,
      createdAt: true,
      details: true,
    },
  })

  const rows: AdminQuoteOrderRow[] = orders.map((order) => {
    const details = (order.details ?? {}) as {
      quoteFor?: string
      deliveryMethod?: string
    }
    return {
      id: order.id,
      reference: order.reference,
      name: order.name,
      phone: order.phone,
      address: order.address,
      status: order.status,
      itemCount: order.itemCount,
      unitCount: order.unitCount,
      totalCents: order.totalCents,
      createdAt: order.createdAt.toISOString(),
      quoteFor: details.quoteFor ?? null,
      deliveryMethod: details.deliveryMethod ?? null,
    }
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Orders</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Quote requests from the storefront. Track status, payment and
          dispatch from here.
        </p>
      </div>
      <Suspense fallback={<div className="text-sm text-muted-foreground">Loading orders…</div>}>
        <QuoteOrdersList orders={rows} />
      </Suspense>
    </div>
  )
}
