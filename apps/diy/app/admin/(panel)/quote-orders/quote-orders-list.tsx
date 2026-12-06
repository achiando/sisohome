"use client"

import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useCallback, useTransition } from "react"
import { formatKsh } from "@/lib/money"
import {
  QUOTE_ORDER_STATUSES,
  quoteStatusLabel,
} from "@/lib/quote-order-status"

export interface AdminQuoteOrderRow {
  id: string
  reference: string
  name: string
  phone: string
  address: string
  status: string
  itemCount: number
  unitCount: number
  totalCents: number
  createdAt: string
  quoteFor: string | null
  deliveryMethod: string | null
}

const STATUS_FILTERS = [
  { value: "ALL", label: "All" },
  ...QUOTE_ORDER_STATUSES.map((status) => ({
    value: status,
    label: quoteStatusLabel(status),
  })),
] as const

const TYPE_FILTERS = [
  { value: "all", label: "All types" },
  { value: "individual", label: "Individual" },
  { value: "company", label: "Company" },
  { value: "institution", label: "Institution" },
] as const

const DELIVERY_FILTERS = [
  { value: "all", label: "All delivery" },
  { value: "collect", label: "Shop" },
  { value: "delivery", label: "Courier" },
] as const

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString("en-KE", {
      dateStyle: "medium",
      timeStyle: "short",
    })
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
    case "COMPLETED":
      return "border-emerald-200 bg-emerald-50 text-emerald-700"
    case "DISPATCHED":
      return "border-cyan-200 bg-cyan-50 text-cyan-700"
    default:
      return "border-line bg-white text-muted-foreground"
  }
}

function typeLabel(value: string | null): string | null {
  if (value === "company") return "Company"
  if (value === "institution") return "Institution"
  if (value === "individual") return "Individual"
  return null
}

function deliveryLabel(value: string | null): string | null {
  if (value === "collect") return "Shop"
  if (value === "delivery") return "Courier"
  return null
}

export function QuoteOrdersList({ orders }: { orders: AdminQuoteOrderRow[] }) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [, startTransition] = useTransition()

  const status = searchParams.get("status") ?? "ALL"
  const type = searchParams.get("type") ?? "all"
  const delivery = searchParams.get("delivery") ?? "all"
  const q = searchParams.get("q") ?? ""

  const setParam = useCallback(
    (key: string, value: string) => {
      const next = new URLSearchParams(searchParams.toString())
      if (!value || value === "ALL" || value === "all") {
        next.delete(key)
      } else {
        next.set(key, value)
      }
      const qs = next.toString()
      startTransition(() => {
        router.replace(qs ? `?${qs}` : "/admin/quote-orders", {
          scroll: false,
        })
      })
    },
    [router, searchParams],
  )

  const filtered = orders.filter((order) => {
    if (status !== "ALL" && order.status !== status) return false
    if (type !== "all" && (order.quoteFor ?? "individual") !== type) return false
    if (delivery !== "all" && (order.deliveryMethod ?? "collect") !== delivery) {
      return false
    }
    if (q) {
      const needle = q.toLowerCase()
      const hay = `${order.reference} ${order.name} ${order.phone}`.toLowerCase()
      if (!hay.includes(needle)) return false
    }
    return true
  })

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3">
        <div
          role="tablist"
          aria-label="Filter by status"
          className="flex gap-2 overflow-x-auto pb-1"
        >
          {STATUS_FILTERS.map((filter) => {
            const active = status === filter.value
            return (
              <button
                key={filter.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setParam("status", filter.value)}
                className={[
                  "min-h-10 shrink-0 rounded-full border px-3 text-sm font-medium transition-colors",
                  active
                    ? "border-brand bg-brand text-white"
                    : "border-line bg-white text-muted-foreground hover:bg-muted",
                ].join(" ")}
              >
                {filter.label}
              </button>
            )
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor="orders-type-filter">
            Customer type
          </label>
          <select
            id="orders-type-filter"
            value={type}
            onChange={(event) => setParam("type", event.target.value)}
            className="min-h-11 rounded-lg border border-line bg-white px-3 text-sm"
          >
            {TYPE_FILTERS.map((filter) => (
              <option key={filter.value} value={filter.value}>
                {filter.label}
              </option>
            ))}
          </select>

          <label className="sr-only" htmlFor="orders-delivery-filter">
            Delivery method
          </label>
          <select
            id="orders-delivery-filter"
            value={delivery}
            onChange={(event) => setParam("delivery", event.target.value)}
            className="min-h-11 rounded-lg border border-line bg-white px-3 text-sm"
          >
            {DELIVERY_FILTERS.map((filter) => (
              <option key={filter.value} value={filter.value}>
                {filter.label}
              </option>
            ))}
          </select>

          <label className="sr-only" htmlFor="orders-search">
            Search orders
          </label>
          <input
            id="orders-search"
            type="search"
            defaultValue={q}
            placeholder="Search ref, name, phone"
            onChange={(event) => setParam("q", event.target.value.trim())}
            className="min-h-11 w-full max-w-xs rounded-lg border border-line bg-white px-3 text-sm sm:w-auto"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border bg-card p-8 text-center text-muted-foreground">
          {orders.length === 0
            ? "No quote orders yet. Customer quotes saved from /quote will appear here."
            : "No orders match these filters."}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border bg-card">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead>
              <tr className="border-b text-muted-foreground">
                <th className="px-4 py-3 font-medium">Quote</th>
                <th className="px-4 py-3 font-medium">Customer</th>
                <th className="px-4 py-3 font-medium">Type</th>
                <th className="px-4 py-3 font-medium">Items</th>
                <th className="px-4 py-3 font-medium">Total</th>
                <th className="px-4 py-3 font-medium">Delivery</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((order) => (
                <tr
                  key={order.id}
                  className="border-b last:border-0 hover:bg-muted/40"
                >
                  <td className="px-4 py-3 font-mono text-xs sm:text-sm">
                    {order.reference}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium">{order.name}</div>
                    <div className="text-muted-foreground">{order.phone}</div>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {typeLabel(order.quoteFor) ?? "—"}
                  </td>
                  <td className="px-4 py-3 tabular-nums">
                    {order.itemCount} / {order.unitCount}
                  </td>
                  <td className="px-4 py-3 font-medium tabular-nums">
                    {formatKsh(order.totalCents)}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {deliveryLabel(order.deliveryMethod) ?? "—"}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full border px-2 py-0.5 text-xs font-medium ${statusTone(order.status)}`}
                    >
                      {quoteStatusLabel(order.status)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {formatDate(order.createdAt)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/admin/quote-orders/${order.id}`}
                      className="font-medium text-brand hover:underline"
                    >
                      Open
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
