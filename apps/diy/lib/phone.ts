/** Shared phone normalization for admin customer grouping. */

/** Digits-only key for grouping quotes by the same person. */
export function normalizePhone(value: string): string {
  const digits = value.replace(/\D/g, "")
  if (digits.startsWith("254") && digits.length === 12) {
    return `0${digits.slice(3)}`
  }
  if (digits.startsWith("0") && digits.length === 10) {
    return digits
  }
  return digits
}

/** True when two stored phone strings refer to the same number. */
export function phoneMatches(a: string, b: string): boolean {
  const na = normalizePhone(a)
  const nb = normalizePhone(b)
  if (!na || !nb) return false
  return na === nb || na.endsWith(nb.slice(-9)) || nb.endsWith(na.slice(-9))
}

/** WhatsApp deep-link digits for a stored phone string. */
export function whatsappDigits(phone: string): string {
  return phone.replace(/\D/g, "")
}
