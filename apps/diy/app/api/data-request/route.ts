import { NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { cleanText } from "@/lib/validate"

export const runtime = "nodejs"

/** Simple in-memory per-IP throttle for this PII endpoint. */
const WINDOW_MS = 60_000
const MAX_PER_WINDOW = 10
const hits = new Map<string, { count: number; resetAt: number }>()

function rateLimited(ip: string): boolean {
  const now = Date.now()
  const entry = hits.get(ip)
  if (!entry || entry.resetAt <= now) {
    hits.set(ip, { count: 1, resetAt: now + WINDOW_MS })
    if (hits.size > 5_000) {
      for (const [key, value] of hits) {
        if (value.resetAt <= now) hits.delete(key)
      }
    }
    return false
  }
  entry.count += 1
  return entry.count > MAX_PER_WINDOW
}

function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim()
    if (first) return first.slice(0, 64)
  }
  return "unknown"
}

/** Digits-only phone, with Kenya prefixes normalised to the local form. */
function normalizePhone(value: string): string {
  let digits = value.replace(/\D/g, "")
  if (digits.startsWith("254") && digits.length === 12) digits = "0" + digits.slice(3)
  else if (digits.startsWith("254") && digits.length === 13) digits = "0" + digits.slice(4)
  return digits
}

function phoneMatches(stored: string, query: string): boolean {
  const a = normalizePhone(stored)
  const b = normalizePhone(query)
  if (!a || !b) return false
  return a === b || a.endsWith(b.slice(-9)) || b.endsWith(a.slice(-9))
}

interface OrderDetailsLike {
  email?: string | null
  businessEmail?: string | null
  companyName?: string | null
}

function orderEmails(details: unknown): string[] {
  if (!details || typeof details !== "object") return []
  const d = details as OrderDetailsLike
  const out: string[] = []
  if (d.email) out.push(d.email.toLowerCase())
  if (d.businessEmail) out.push(d.businessEmail.toLowerCase())
  return out
}

export async function POST(request: Request) {
  const ip = clientIp(request)
  if (rateLimited(ip)) {
    return NextResponse.json(
      { success: false, error: "Too many requests — please wait a minute and try again." },
      { status: 429 },
    )
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid request body." },
      { status: 400 },
    )
  }

  const raw = body && typeof body === "object" ? (body as Record<string, unknown>) : {}

  const action = cleanText(raw.action)
  if (action !== "download" && action !== "delete") {
    return NextResponse.json(
      { success: false, error: "Action must be download or delete." },
      { status: 400 },
    )
  }

  const phone = cleanText(raw.phone)
  const email = cleanText(raw.email).toLowerCase()
  const name = cleanText(raw.name)

  if (normalizePhone(phone).length < 9) {
    return NextResponse.json(
      { success: false, fieldErrors: { phone: "Enter the phone number used on your quote." } },
      { status: 400 },
    )
  }

  try {
    // Narrow in SQL on the raw phone digits, then refine with normalisation.
    const phoneDigits = normalizePhone(phone)
    const suffix = phoneDigits.slice(-9)
    const orders = await prisma.diyQuoteOrder.findMany({
      where: suffix
        ? { phone: { contains: suffix } }
        : {},
      orderBy: { createdAt: "desc" },
      take: 200,
      include: { consents: true },
    })

    // Match: phone always; when the order has an email, the query email
    // must also match (prevents deletion by phone alone if emails exist).
    const matched = orders.filter((order) => {
      if (!phoneMatches(order.phone, phone)) return false
      const emails = orderEmails(order.details)
      if (emails.length > 0) {
        if (!email) return false
        if (!emails.includes(email)) return false
      }
      if (name && order.name.toLowerCase() !== name.toLowerCase()) return false
      return true
    })

    if (matched.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error:
            "No quote records found for those details. Check the phone (and email, if your quote had one) or contact info@abilahome.com.",
        },
        { status: 404 },
      )
    }

    if (action === "download") {
      const payload = {
        exportedAt: new Date().toISOString(),
        records: matched.map((order) => ({
          reference: order.reference,
          name: order.name,
          phone: order.phone,
          address: order.address,
          notes: order.notes,
          status: order.status,
          details: order.details,
          items: order.items,
          itemCount: order.itemCount,
          unitCount: order.unitCount,
          subtotalCents: order.subtotalCents,
          taxCents: order.taxCents,
          totalCents: order.totalCents,
          source: order.source,
          createdAt: order.createdAt,
          consents: order.consents.map((consent) => ({
            type: consent.type,
            policyVersion: consent.policyVersion,
            decision: consent.decision,
            createdAt: consent.createdAt,
          })),
        })),
      }

      return new NextResponse(JSON.stringify(payload, null, 2), {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          "Content-Disposition": `attachment; filename="abilahome-data-export.json"`,
        },
      })
    }

    // delete — hard delete matched orders (consents cascade).
    const ids = matched.map((order) => order.id)
    const result = await prisma.diyQuoteOrder.deleteMany({
      where: { id: { in: ids } },
    })

    // Also remove cookie-consent rows tied to the same visitor ids is not
    // possible without a verified visitor cookie; those rows hold no PII
    // beyond IP/UA and are covered by the privacy policy retention note.
    return NextResponse.json({
      success: true,
      deleted: result.count,
      message: `Deleted ${result.count} quote record${result.count === 1 ? "" : "s"} and their consent proof.`,
    })
  } catch (error) {
    console.error("[data-request] failed", error)
    return NextResponse.json(
      { success: false, error: "Could not process your request — please try again." },
      { status: 500 },
    )
  }
}
