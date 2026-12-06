import { cookies } from "next/headers"

/**
 * Anonymous visitor identity for consent proof. One httpOnly cookie,
 * set when a consent decision is first recorded; no PII.
 */
export const VISITOR_COOKIE = "tijwa_diy_visitor"
const VISITOR_MAX_AGE_SECONDS = 60 * 60 * 24 * 365 // 12 months

const VISITOR_PATTERN = /^[0-9a-f]{32}$/i

function generateVisitorId(): string {
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")
}

/** Read the visitor cookie if present and well-formed. */
export async function readVisitorId(): Promise<string | null> {
  const store = await cookies()
  const raw = store.get(VISITOR_COOKIE)?.value
  if (raw && VISITOR_PATTERN.test(raw)) return raw.toLowerCase()
  return null
}

/** Visitor id to record with this consent (existing or freshly generated). */
export async function ensureVisitorId(): Promise<string> {
  const existing = await readVisitorId()
  if (existing) return existing
  return generateVisitorId()
}

/** Set the visitor cookie (call on first consent, after reading id). */
export function setVisitorCookie(response: {
  cookies: { set: (...args: [string, string, Record<string, unknown>]) => void }
}, visitorId: string): void {
  response.cookies.set(VISITOR_COOKIE, visitorId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: VISITOR_MAX_AGE_SECONDS,
  })
}
