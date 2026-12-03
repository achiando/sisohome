import type { Metadata } from "next"
import { prisma } from "@/lib/db"
import {
  QuoteOrdersList,
  type AdminQuoteOrderRow,
} from "./quote-orders-list"

export const metadata: Metadata = {
  title: "Quote Orders - Abilahome Electronics Admin",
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
    },
  })

  const rows: AdminQuoteOrderRow[] = orders.map((order) => ({
    ...order,
    createdAt: order.createdAt.toISOString(),
  }))

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Quote Orders</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Saved quote requests from the storefront. Follow up via phone or
          WhatsApp using the reference in the customer message.
        </p>
      </div>
      <QuoteOrdersList orders={rows} />
    </div>
  )
}
