"use client"

import Link from "next/link"
import { formatKsh } from "@/lib/money"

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
}

const STATUS_LABELS: Record<string, string> = {
  NEW: "New",
  CONTACTED: "Contacted",
  QUOTED: "Quoted",
  CONVERTED: "Converted",
  CLOSED: "Closed",
}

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

export function QuoteOrdersList({ orders }: { orders: AdminQuoteOrderRow[] }) {
  if (orders.length === 0) {
    return (
      <div className="rounded-2xl border bg-card p-8 text-center text-muted-foreground">
        No quote orders yet. Customer quotes saved from /quote will appear here.
      </div>
    )
  }

  return (
    <div className="overflow-x-auto rounded-2xl border bg-card">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead>
          <tr className="border-b text-muted-foreground">
            <th className="px-4 py-3 font-medium">Ref</th>
            <th className="px-4 py-3 font-medium">Customer</th>
            <th className="px-4 py-3 font-medium">Items</th>
            <th className="px-4 py-3 font-medium">Total</th>
            <th className="px-4 py-3 font-medium">Status</th>
            <th className="px-4 py-3 font-medium">Created</th>
            <th className="px-4 py-3 font-medium">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <tr key={order.id} className="border-b last:border-0 hover:bg-muted/40">
              <td className="px-4 py-3 font-mono text-xs sm:text-sm">
                {order.reference}
              </td>
              <td className="px-4 py-3">
                <div className="font-medium">{order.name}</div>
                <div className="text-muted-foreground">{order.phone}</div>
              </td>
              <td className="px-4 py-3 tabular-nums">
                {order.itemCount} / {order.unitCount}
              </td>
              <td className="px-4 py-3 font-medium tabular-nums">
                {formatKsh(order.totalCents)}
              </td>
              <td className="px-4 py-3">
                <span className="inline-flex rounded-full border px-2 py-0.5 text-xs font-medium">
                  {STATUS_LABELS[order.status] ?? order.status}
                </span>
              </td>
              <td className="px-4 py-3 text-muted-foreground">
                {formatDate(order.createdAt)}
              </td>
              <td className="px-4 py-3 text-right">
                <Link
                  href={`/admin/quote-orders/${order.id}`}
                  className="font-medium text-primary hover:underline"
                >
                  Open
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
