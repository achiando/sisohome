/** Modes of payment admins can record on a quote order. */
export const PAYMENT_MODES = [
  "M-Pesa",
  "Bank transfer",
  "Card",
  "Cash",
  "Other",
] as const

export type PaymentMode = (typeof PAYMENT_MODES)[number]

export function isPaymentMode(value: string): value is PaymentMode {
  return (PAYMENT_MODES as readonly string[]).includes(value)
}

export function paymentModeLabel(value: string | null | undefined): string {
  return value && value.length > 0 ? value : "Not recorded"
}
