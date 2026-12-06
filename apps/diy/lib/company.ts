/**
 * Company contact facts for legal pages. Values come from env so the
 * operator can fill them without a code change; placeholders are shown
 * until then (never fabricate an address or phone number).
 */
const PLACEHOLDER_ADDRESS = "[REGISTERED ADDRESS]"
const PLACEHOLDER_PHONE = "[PHONE]"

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

export function isPlaceholder(value: string): boolean {
  return value.startsWith("[") && value.endsWith("]")
}
