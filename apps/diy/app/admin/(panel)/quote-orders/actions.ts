"use server"

import { revalidatePath } from "next/cache"
import { prisma } from "@/lib/db"
import { requireAdmin } from "@/lib/admin"
import { isQuoteOrderStatus } from "@/lib/quote-order"
import { cleanText } from "@/lib/validate"

function revalidateOrder(id: string) {
  revalidatePath("/admin/quote-orders")
  revalidatePath("/admin/quote-orders/" + id)
  revalidatePath("/admin")
}

export async function updateQuoteOrderStatus(
  id: string,
  status: string,
): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin()

  if (!isQuoteOrderStatus(status)) {
    return { ok: false, error: "Unknown status." }
  }

  const existing = await prisma.diyQuoteOrder.findUnique({
    where: { id },
    select: { id: true, status: true },
  })
  if (!existing) {
    return { ok: false, error: "Quote order not found." }
  }

  const data: {
    status: string
    paidAt?: Date | null
    dispatchedAt?: Date | null
  } = { status }

  // Timestamps follow the lifecycle; never clear an earlier stamp on rollback.
  if (status === "PAID" || status === "DISPATCHED" || status === "COMPLETED") {
    const current = await prisma.diyQuoteOrder.findUnique({
      where: { id },
      select: { paidAt: true },
    })
    if (!current?.paidAt) data.paidAt = new Date()
  }
  if (status === "DISPATCHED" || status === "COMPLETED") {
    const current = await prisma.diyQuoteOrder.findUnique({
      where: { id },
      select: { dispatchedAt: true },
    })
    if (!current?.dispatchedAt) data.dispatchedAt = new Date()
  }

  await prisma.diyQuoteOrder.update({ where: { id }, data })
  revalidateOrder(id)
  return { ok: true }
}

export async function updateQuoteOrderInternalNotes(
  id: string,
  notes: string,
): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin()

  const cleaned = cleanText(notes)
  if (cleaned.length > 2000) {
    return { ok: false, error: "Notes are too long (max 2000 characters)." }
  }

  const result = await prisma.diyQuoteOrder.updateMany({
    where: { id },
    data: { internalNotes: cleaned || null },
  })
  if (result.count === 0) {
    return { ok: false, error: "Quote order not found." }
  }

  revalidateOrder(id)
  return { ok: true }
}

export async function updateQuoteOrderDispatch(
  id: string,
  input: {
    waybillNumber?: string
    courierPartner?: string
    dispatch: boolean
  },
): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin()

  const waybill = cleanText(input.waybillNumber ?? "")
  const courierPartner = cleanText(input.courierPartner ?? "")

  if (waybill.length > 120) {
    return { ok: false, error: "Waybill number is too long." }
  }
  if (courierPartner.length > 120) {
    return { ok: false, error: "Courier partner name is too long." }
  }
  if (input.dispatch && !waybill && !courierPartner) {
    return {
      ok: false,
      error: "Enter a waybill number or courier partner before dispatching.",
    }
  }

  const existing = await prisma.diyQuoteOrder.findUnique({
    where: { id },
    select: { id: true, paidAt: true },
  })
  if (!existing) {
    return { ok: false, error: "Quote order not found." }
  }

  const data: {
    waybillNumber: string | null
    courierPartner: string | null
    dispatchedAt: Date | null
    status?: string
    paidAt?: Date
  } = {
    waybillNumber: waybill || null,
    courierPartner: courierPartner || null,
    dispatchedAt: input.dispatch ? new Date() : null,
  }

  if (input.dispatch) {
    // Marking dispatched implies payment was received for prepaid courier flow.
    if (!existing.paidAt) data.paidAt = new Date()
    data.status = "DISPATCHED"
  }

  await prisma.diyQuoteOrder.update({ where: { id }, data })
  revalidateOrder(id)
  return { ok: true }
}
