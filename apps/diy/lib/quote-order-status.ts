export const QUOTE_ORDER_STATUSES = [
  "NEW",
  "QUOTED",
  "AWAITING_PAYMENT",
  "PAID",
  "DISPATCHED",
  "COMPLETED",
] as const

export type QuoteOrderStatus = (typeof QUOTE_ORDER_STATUSES)[number]

export const QUOTE_ORDER_STATUS_LABELS: Record<QuoteOrderStatus, string> = {
  NEW: "New",
  QUOTED: "Quoted",
  AWAITING_PAYMENT: "Awaiting payment",
  PAID: "Paid",
  DISPATCHED: "Dispatched",
  COMPLETED: "Completed",
}

/** Stepper order for the order-detail timeline. */
export const QUOTE_ORDER_STATUS_FLOW = QUOTE_ORDER_STATUSES

export function isQuoteOrderStatus(value: string): value is QuoteOrderStatus {
  return (QUOTE_ORDER_STATUSES as readonly string[]).includes(value)
}

export function quoteStatusLabel(status: string): string {
  return (
    QUOTE_ORDER_STATUS_LABELS[status as QuoteOrderStatus] ?? status
  )
}
