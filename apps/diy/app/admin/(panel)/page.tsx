import Link from "next/link"
import {
  AlertTriangle,
  ArrowRight,
  ClipboardList,
  Package,
  Timer,
  Wallet,
} from "lucide-react"
import { Badge } from "@workspace/ui/components/badge"
import { formatKsh } from "@/lib/money"
import { prisma } from "@/lib/db"
import { quoteStatusLabel } from "@/lib/quote-order-status"

const LOW_STOCK_THRESHOLD = 5

function formatShortDate(iso: string): string {
  try {
    const date = new Date(iso)
    const now = new Date()
    const startOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
    )
    if (date >= startOfToday) {
      return date.toLocaleTimeString("en-KE", {
        hour: "numeric",
        minute: "2-digit",
      })
    }
    return date.toLocaleDateString("en-KE", { day: "numeric", month: "short" })
  } catch {
    return iso
  }
}

function statusTone(status: string): string {
  switch (status) {
    case "NEW":
      return "border-brand/30 bg-brand-tint text-brand"
    case "QUOTED":
      return "border-blue-200 bg-blue-50 text-blue-700"
    case "AWAITING_PAYMENT":
      return "border-amber-200 bg-amber-50 text-amber-700"
    case "PAID":
      return "border-emerald-200 bg-emerald-50 text-emerald-700"
    case "DISPATCHED":
      return "border-cyan-200 bg-cyan-50 text-cyan-700"
    case "COMPLETED":
      return "border-emerald-200 bg-emerald-50 text-emerald-700"
    default:
      return "border-line bg-white text-muted-foreground"
  }
}

export default async function AdminDashboardPage() {
  const [
    newCount,
    awaitingPaymentCount,
    paidCount,
    dispatchedCount,
    lowStockCount,
    recentOrders,
    lowStockProducts,
  ] = await Promise.all([
    prisma.diyQuoteOrder.count({ where: { status: "NEW" } }),
    prisma.diyQuoteOrder.count({ where: { status: "AWAITING_PAYMENT" } }),
    prisma.diyQuoteOrder.count({ where: { status: "PAID" } }),
    prisma.diyQuoteOrder.count({ where: { status: "DISPATCHED" } }),
    prisma.diyProduct.count({
      where: {
        isActive: true,
        stockQty: { not: null, lte: LOW_STOCK_THRESHOLD },
      },
    }),
    prisma.diyQuoteOrder.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      select: {
        id: true,
        reference: true,
        name: true,
        status: true,
        totalCents: true,
        createdAt: true,
        details: true,
      },
    }),
    prisma.diyProduct.findMany({
      where: {
        isActive: true,
        stockQty: { not: null, lte: LOW_STOCK_THRESHOLD },
      },
      orderBy: { stockQty: "asc" },
      take: 6,
      select: { id: true, name: true, slug: true, stockQty: true },
    }),
  ])

  const stats = [
    {
      label: "New quote requests",
      hint: "Need a reply",
      value: newCount,
      href: "/admin/quote-orders?status=NEW",
      icon: ClipboardList,
    },
    {
      label: "Awaiting payment",
      hint: "Quote accepted",
      value: awaitingPaymentCount,
      href: "/admin/quote-orders?status=AWAITING_PAYMENT",
      icon: Timer,
    },
    {
      label: "Paid, not yet sent",
      hint: "Ready to dispatch",
      value: paidCount,
      href: "/admin/quote-orders?status=PAID",
      icon: Wallet,
    },
    {
      label: "In transit",
      hint: "With courier",
      value: dispatchedCount,
      href: "/admin/quote-orders?status=DISPATCHED",
      icon: ArrowRight,
    },
    {
      label: "Low stock items",
      hint: `Under ${LOW_STOCK_THRESHOLD} units`,
      value: lowStockCount,
      href: "/admin/products?stock=low",
      icon: AlertTriangle,
    },
  ]

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Quote requests, payments and stock at a glance.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/admin/products/new"
            className="inline-flex min-h-11 items-center rounded-lg bg-brand px-4 text-sm font-semibold text-white transition-colors hover:bg-brand/90"
          >
            Add product
          </Link>
          <Link
            href="/admin/quote-orders"
            className="inline-flex min-h-11 items-center rounded-lg border border-line bg-white px-4 text-sm font-medium transition-colors hover:bg-muted"
          >
            All orders
          </Link>
        </div>
      </div>

      <section aria-label="Key numbers" className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <Link
              key={stat.label}
              href={stat.href}
              className="group rounded-2xl border bg-card p-4 transition-shadow hover:shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-medium text-muted-foreground">
                  {stat.label}
                </p>
                <Icon
                  className="h-4 w-4 shrink-0 text-muted-foreground"
                  aria-hidden
                />
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums md:text-3xl">
                {stat.value}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">{stat.hint}</p>
            </Link>
          )
        })}
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <section
          aria-labelledby="recent-orders-heading"
          className="lg:col-span-2"
        >
          <div className="mb-3 flex items-center justify-between">
            <h2 id="recent-orders-heading" className="text-lg font-semibold">
              Recent quote requests
            </h2>
            <Link
              href="/admin/quote-orders"
              className="text-sm font-medium text-brand hover:underline"
            >
              View all
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <div className="rounded-2xl border bg-card p-8 text-center text-sm text-muted-foreground">
              No quote requests yet. Leads from /quote appear here.
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border bg-card">
              <ul>
                {recentOrders.map((order, index) => {
                  const details = (order.details ?? {}) as {
                    quoteFor?: string
                  }
                  const typeLabel =
                    details.quoteFor === "company"
                      ? "Company"
                      : details.quoteFor === "institution"
                        ? "Institution"
                        : details.quoteFor === "individual"
                          ? "Individual"
                          : null
                  return (
                    <li
                      key={order.id}
                      className={index ? "border-t" : ""}
                    >
                      <Link
                        href={`/admin/quote-orders/${order.id}`}
                        className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 transition-colors hover:bg-muted/40"
                      >
                        <span className="font-mono text-xs text-muted-foreground">
                          {order.reference}
                        </span>
                        <span className="min-w-0 flex-1 truncate text-sm font-medium">
                          {order.name}
                          {typeLabel ? (
                            <span className="text-muted-foreground">
                              {" "}
                              · {typeLabel}
                            </span>
                          ) : null}
                        </span>
                        <span className="text-sm font-medium tabular-nums">
                          {formatKsh(order.totalCents)}
                        </span>
                        <span
                          className={`inline-flex rounded-full border px-2 py-0.5 text-xs font-medium ${statusTone(order.status)}`}
                        >
                          {quoteStatusLabel(order.status)}
                        </span>
                        <span className="w-16 text-right text-xs text-muted-foreground">
                          {formatShortDate(order.createdAt.toISOString())}
                        </span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}
        </section>

        <section aria-labelledby="low-stock-heading">
          <div className="mb-3 flex items-center justify-between">
            <h2 id="low-stock-heading" className="text-lg font-semibold">
              Low stock
            </h2>
            <Link
              href="/admin/products?stock=low"
              className="text-sm font-medium text-brand hover:underline"
            >
              Products
            </Link>
          </div>

          {lowStockProducts.length === 0 ? (
            <div className="rounded-2xl border bg-card p-6 text-center text-sm text-muted-foreground">
              No products are low on stock.
            </div>
          ) : (
            <ul className="overflow-hidden rounded-2xl border bg-card">
              {lowStockProducts.map((product, index) => (
                <li key={product.id} className={index ? "border-t" : ""}>
                  <Link
                    href={`/admin/products/${product.id}`}
                    className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-muted/40"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">
                        {product.name}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {product.stockQty} left
                      </span>
                    </span>
                    <Badge
                      variant="warning"
                      className="shrink-0 text-[10px] uppercase"
                    >
                      Low
                    </Badge>
                  </Link>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-4 rounded-2xl border border-line bg-white p-4 text-xs text-muted-foreground">
            <Package className="mb-2 h-4 w-4" aria-hidden />
            Stock is optional. Leave quantity empty when you do not track
            inventory for a product.
          </div>
        </section>
      </div>
    </div>
  )
}
