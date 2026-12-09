export function formatKsh(cents: number | null | undefined): string | null {
  if (cents === null || cents === undefined || !Number.isFinite(cents)) {
    return null
  }
  return `KSh ${(cents / 100).toLocaleString("en-KE", { maximumFractionDigits: 2 })}`
}

/**
 * Product-facing price. Returns null when there is no real price
 * (null/undefined/0 cents) so callers can show "Price on request"
 * instead of a misleading "KSh 0". Never use for admin totals —
 * formatKsh keeps its original semantics there.
 */
export function formatProductPrice(
  cents: number | null | undefined,
): string | null {
  if (cents === null || cents === undefined || !Number.isFinite(cents)) {
    return null
  }
  if (cents <= 0) return null
  return formatKsh(cents)
}

export const VAT_RATE = 0.16
