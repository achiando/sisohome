"use server"

import { revalidatePath } from "next/cache"
import { prisma } from "@/lib/db"
import { requireAdmin } from "@/lib/admin"
import { cleanText } from "@/lib/validate"
import type { SaveResult } from "@/lib/validate"

export interface SettingsInput {
  shopAddress: string
  openingHours: string
  whatsappQuotes: string
  paymentMethods: string
}

export async function updateSettings(input: SettingsInput): Promise<SaveResult> {
  await requireAdmin()

  const fieldErrors: Record<string, string> = {}
  const shopAddress = cleanText(input.shopAddress)
  const openingHours = cleanText(input.openingHours)
  const whatsappQuotes = cleanText(input.whatsappQuotes)
  const paymentMethods = cleanText(input.paymentMethods)

  if (whatsappQuotes && !/^[\d\s+()-]{7,20}$/.test(whatsappQuotes)) {
    fieldErrors.whatsappQuotes =
      "Enter a phone number like 0712 345 678, or leave blank."
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, fieldErrors }
  }

  await prisma.diySettings.upsert({
    where: { id: "default" },
    create: {
      id: "default",
      shopAddress: shopAddress || null,
      openingHours: openingHours || null,
      whatsappQuotes: whatsappQuotes || null,
      paymentMethods: paymentMethods || null,
    },
    update: {
      shopAddress: shopAddress || null,
      openingHours: openingHours || null,
      whatsappQuotes: whatsappQuotes || null,
      paymentMethods: paymentMethods || null,
    },
  })

  revalidatePath("/admin/settings")
  revalidatePath("/", "layout")
  return { ok: true }
}

export async function createCourierPartner(
  input: { name: string; sortOrder: number },
): Promise<SaveResult & { id?: string }> {
  await requireAdmin()

  const name = cleanText(input.name)
  if (name.length < 2) {
    return {
      ok: false,
      fieldErrors: { name: "Enter a courier name of at least 2 characters." },
    }
  }

  const existing = await prisma.diyCourierPartner.findFirst({
    where: { name: { equals: name, mode: "insensitive" } },
    select: { id: true },
  })
  if (existing) {
    return {
      ok: false,
      fieldErrors: { name: "A courier partner with that name already exists." },
    }
  }

  const sortOrder = Number.isFinite(Number(input.sortOrder))
    ? Math.max(0, Math.trunc(Number(input.sortOrder)))
    : 0

  const created = await prisma.diyCourierPartner.create({
    data: { name, sortOrder },
    select: { id: true },
  })

  revalidatePath("/admin/settings")
  return { ok: true, id: created.id }
}

export async function updateCourierPartner(
  id: string,
  input: { name: string; isActive: boolean; sortOrder: number },
): Promise<SaveResult> {
  await requireAdmin()

  const existing = await prisma.diyCourierPartner.findUnique({
    where: { id },
    select: { id: true },
  })
  if (!existing) return { ok: false, error: "That courier no longer exists." }

  const name = cleanText(input.name)
  if (name.length < 2) {
    return {
      ok: false,
      fieldErrors: { name: "Enter a courier name of at least 2 characters." },
    }
  }

  const duplicate = await prisma.diyCourierPartner.findFirst({
    where: {
      id: { not: id },
      name: { equals: name, mode: "insensitive" },
    },
    select: { id: true },
  })
  if (duplicate) {
    return {
      ok: false,
      fieldErrors: { name: "A courier partner with that name already exists." },
    }
  }

  const sortOrder = Number.isFinite(Number(input.sortOrder))
    ? Math.max(0, Math.trunc(Number(input.sortOrder)))
    : 0

  await prisma.diyCourierPartner.update({
    where: { id },
    data: { name, isActive: input.isActive === true, sortOrder },
  })

  revalidatePath("/admin/settings")
  revalidatePath("/admin/quote-orders")
  return { ok: true }
}

export async function deleteCourierPartner(id: string): Promise<SaveResult> {
  await requireAdmin()

  const existing = await prisma.diyCourierPartner.findUnique({
    where: { id },
    select: { id: true },
  })
  if (!existing) return { ok: false, error: "That courier no longer exists." }

  await prisma.diyCourierPartner.delete({ where: { id } })
  revalidatePath("/admin/settings")
  return { ok: true }
}
