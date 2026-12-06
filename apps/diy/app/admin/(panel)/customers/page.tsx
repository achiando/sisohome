import type { Metadata } from "next"
import { prisma } from "@/lib/db"
import { normalizePhone, whatsappDigits } from "@/lib/phone"
import { quoteStatusLabel } from "@/lib/quote-order-status"
import { CustomersList, type AdminCustomer } from "./customers-list"

export const metadata: Metadata = {
  title: "Customers - Abilahome Electronics Admin",
}

export default async function AdminCustomersPage() {
  const orders = await prisma.diyQuoteOrder.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      reference: true,
      name: true,
      phone: true,
      status: true,
      totalCents: true,
      createdAt: true,
    },
  })

  const byPhone = new Map<string, AdminCustomer>()

  for (const order of orders) {
    const key = normalizePhone(order.phone)
    if (!key) continue

    const existing = byPhone.get(key)
    if (!existing) {
      byPhone.set(key, {
        phoneKey: key,
        phone: order.phone,
        whatsapp: whatsappDigits(order.phone),
        name: order.name,
        orderCount: 1,
        totalCents: order.totalCents,
        lastOrderAt: order.createdAt,
        latestOrderId: order.id,
        latestReference: order.reference,
        latestStatus: order.status,
        latestStatusLabel: quoteStatusLabel(order.status),
      })
      continue
    }

    existing.orderCount += 1
    existing.totalCents += order.totalCents
    if (order.createdAt >= existing.lastOrderAt) {
      existing.lastOrderAt = order.createdAt
      existing.latestOrderId = order.id
      existing.latestReference = order.reference
      existing.latestStatus = order.status
      existing.latestStatusLabel = quoteStatusLabel(order.status)
      existing.name = order.name
    }
  }

  const customers = [...byPhone.values()].sort(
    (a, b) => b.lastOrderAt.getTime() - a.lastOrderAt.getTime(),
  )

  return <CustomersList customers={customers} />
}
