import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { MessageCircle } from "lucide-react"
import { Badge } from "@workspace/ui/components/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@workspace/ui/components/card"
import { prisma } from "@/lib/db"
import { formatKsh } from "@/lib/money"
import { phoneMatches, whatsappDigits } from "@/lib/phone"
import { quoteStatusLabel } from "@/lib/quote-order-status"

export const metadata: Metadata = {
  title: "Customer - Abilahome Electronics Admin",
}

interface CustomerDetailPageProps {
  params: Promise<{ phone: string }>
}

function statusVariant(
  status: string,
): "neutral" | "success" | "warning" | "error" | "info" {
  if (status === "COMPLETED" || status === "PAID") return "success"
  if (status === "NEW" || status === "QUOTED") return "info"
  if (status === "AWAITING_PAYMENT" || status === "DISPATCHED") return "warning"
  return "neutral"
}

export default async function CustomerDetailPage({
  params,
}: CustomerDetailPageProps) {
  const { phone } = await params
  let phoneKey = ""
  try {
    phoneKey = decodeURIComponent(phone)
  } catch {
    notFound()
  }
  if (!phoneKey) notFound()

  const allOrders = await prisma.diyQuoteOrder.findMany({
    orderBy: { createdAt: "desc" },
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
      paidAt: true,
      dispatchedAt: true,
    },
  })

  const orders = allOrders.filter((order) =>
    phoneMatches(order.phone, phoneKey),
  )
  if (orders.length === 0) notFound()

  const latest = orders[0]!
  const totalCents = orders.reduce((sum, order) => sum + order.totalCents, 0)
  const whatsappHref = `https://wa.me/${whatsappDigits(latest.phone)}?text=${encodeURIComponent(
    `Hello ${latest.name}, regarding your quote(s) with Abilahome Electronics…`,
  )}`

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/admin/customers"
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          ← Customers
        </Link>
        <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">{latest.name}</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {latest.phone} · {orders.length} quote
              {orders.length !== 1 ? "s" : ""} ·{" "}
              {formatKsh(totalCents)} total quoted
            </p>
          </div>
          <a
            href={whatsappHref}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-brand px-4 text-sm font-semibold text-white transition-colors hover:bg-brand/90"
          >
            <MessageCircle className="h-4 w-4" aria-hidden />
            Message on WhatsApp
          </a>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px]">
        <Card>
          <CardHeader>
            <CardTitle>Quote history</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead>
                  <tr className="border-b text-muted-foreground">
                    <th className="pb-2 pr-3 font-medium">Reference</th>
                    <th className="pb-2 pr-3 font-medium">Date</th>
                    <th className="pb-2 pr-3 font-medium">Items</th>
                    <th className="pb-2 pr-3 font-medium">Total</th>
                    <th className="pb-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr key={order.id} className="border-b last:border-0">
                      <td className="py-3 pr-3">
                        <Link
                          href={`/admin/quote-orders/${order.id}`}
                          className="font-medium text-foreground transition-colors hover:text-brand"
                        >
                          {order.reference}
                        </Link>
                      </td>
                      <td className="py-3 pr-3 text-muted-foreground">
                        {order.createdAt.toLocaleDateString("en-KE")}
                      </td>
                      <td className="py-3 pr-3 tabular-nums">
                        {order.itemCount} line{order.itemCount !== 1 ? "s" : ""}
                        <span className="text-muted-foreground">
                          {" "}
                          · {order.unitCount} unit
                          {order.unitCount !== 1 ? "s" : ""}
                        </span>
                      </td>
                      <td className="py-3 pr-3 font-medium tabular-nums">
                        {formatKsh(order.totalCents)}
                      </td>
                      <td className="py-3">
                        <Badge variant={statusVariant(order.status)}>
                          {quoteStatusLabel(order.status)}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Customer details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div>
              <p className="text-muted-foreground">Name</p>
              <p className="font-medium">{latest.name}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Phone</p>
              <p className="font-medium">
                <a
                  href={`tel:${latest.phone.replace(/\s+/g, "")}`}
                  className="text-brand hover:underline"
                >
                  {latest.phone}
                </a>
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Address</p>
              <p className="whitespace-pre-wrap font-medium">{latest.address}</p>
            </div>
            <div>
              <p className="text-muted-foreground">First seen</p>
              <p className="font-medium">
                {orders[orders.length - 1]!.createdAt.toLocaleDateString(
                  "en-KE",
                )}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Latest status</p>
              <Badge variant={statusVariant(latest.status)}>
                {quoteStatusLabel(latest.status)}
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
