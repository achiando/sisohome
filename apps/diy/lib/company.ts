/**
 * Company contact facts for legal pages and commercial documents.
 * Values come from env so the operator can fill them without a code
 * change; placeholders are shown until then (never fabricate an address,
 * phone number, or KRA PIN).
 */
const PLACEHOLDER_ADDRESS = "[REGISTERED ADDRESS]"
const PLACEHOLDER_PHONE = "[PHONE]"
const DEFAULT_COMPANY_NAME = "Abilahome Electronics"

export function getCompanyName(): string {
  const value = process.env.COMPANY_NAME?.trim()
  return value && value.length > 0 ? value : DEFAULT_COMPANY_NAME
}

export function getCompanyAddress(): string {
  const value = process.env.COMPANY_ADDRESS?.trim()
  return value && value.length > 0 ? value : PLACEHOLDER_ADDRESS
}

export function getCompanyPhone(): string {
  const value = process.env.COMPANY_PHONE?.trim()
  return value && value.length > 0 ? value : PLACEHOLDER_PHONE
}

export function getCompanyEmail(): string {
  return process.env.COMPANY_EMAIL?.trim() || "info@abilahome.com"
}

/** Seller KRA PIN — null when unset (never invent one). */
export function getCompanyKraPin(): string | null {
  const value = process.env.COMPANY_KRA_PIN?.trim()
  return value && value.length > 0 ? value : null
}

export function isPlaceholder(value: string): boolean {
  return value.startsWith("[") && value.endsWith("]")
}
