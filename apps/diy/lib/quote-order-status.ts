export const QUOTE_ORDER_STATUSES = [
  "NEW",
  "CONTACTED",
  "QUOTED",
  "CONVERTED",
  "CLOSED",
] as const

export type QuoteOrderStatus = (typeof QUOTE_ORDER_STATUSES)[number]

export function isQuoteOrderStatus(value: string): value is QuoteOrderStatus {
  return (QUOTE_ORDER_STATUSES as readonly string[]).includes(value)
}
