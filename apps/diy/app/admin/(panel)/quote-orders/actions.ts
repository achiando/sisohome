"use server"

import { revalidatePath } from "next/cache"
import { prisma } from "@/lib/db"
import { requireAdmin } from "@/lib/admin"
import { isQuoteOrderStatus } from "@/lib/quote-order"

export async function updateQuoteOrderStatus(
  id: string,
  status: string,
): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin()

  if (!isQuoteOrderStatus(status)) {
    return { ok: false, error: "Unknown status." }
  }

  const result = await prisma.diyQuoteOrder.updateMany({
    where: { id },
    data: { status },
  })

  if (result.count === 0) {
    return { ok: false, error: "Quote order not found." }
  }

  revalidatePath("/admin/quote-orders")
  revalidatePath(`/admin/quote-orders/${id}`)
  return { ok: true }
}
