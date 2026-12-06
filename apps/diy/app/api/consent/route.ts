import { NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { COOKIE_POLICY_VERSION } from "@/lib/consent-versions"
import { ensureVisitorId, setVisitorCookie } from "@/lib/visitor"

export const runtime = "nodejs"

const DECISION_KEYS = ["essential", "preferences", "analytics"] as const

function clientIp(request: Request): string | null {
  const forwarded = request.headers.get("x-forwarded-for")
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim()
    if (first) return first.slice(0, 64)
  }
  return null
}

export async function POST(request: Request) {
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

  const decision: Record<string, boolean> = { essential: true }
  for (const key of DECISION_KEYS) {
    if (key === "essential") continue
    const value = raw[key]
    decision[key] = value === true || value === "true"
  }

  const policyVersion =
    typeof raw.policyVersion === "string" && raw.policyVersion.length > 0
      ? raw.policyVersion.slice(0, 40)
      : COOKIE_POLICY_VERSION

  const visitorId = await ensureVisitorId()
  const userAgent = request.headers.get("user-agent")?.slice(0, 400) ?? null

  try {
    await prisma.diyConsent.create({
      data: {
        visitorId,
        type: "COOKIE_BANNER",
        policyVersion,
        decision,
        ipAddress: clientIp(request),
        userAgent,
      },
      select: { id: true },
    })
  } catch (error) {
    console.error("[consent] create failed", error)
    return NextResponse.json(
      { success: false, error: "Could not save your cookie preferences." },
      { status: 500 },
    )
  }

  const response = NextResponse.json({ success: true })
  setVisitorCookie(response, visitorId)
  return response
}
