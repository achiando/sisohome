import { formatKsh } from "./money"

export interface QuoteItem {
  id: string
  name: string
  categorySlug: string
  slug: string
  quantity: number
  unit: string | null
  price: string | null
  priceCents?: number | null
  sourceProject: string | null
}

export function getItemPriceCents(item: QuoteItem): number | null {
  if (typeof item.priceCents === "number" && Number.isFinite(item.priceCents)) {
    return item.priceCents > 0 ? item.priceCents : null
  }
  if (!item.price) return null
  const numeric = Number(item.price.replace(/[^\d.]/g, ""))
  return Number.isFinite(numeric) && numeric > 0
    ? Math.round(numeric * 100)
    : null
}

const QUOTE_BASKET_KEY = "tijwa_diy_quote_basket"
export const QUOTE_BASKET_EVENT = "tijwa:diy-quote-updated"

function persist(basket: QuoteItem[]): QuoteItem[] {
  localStorage.setItem(QUOTE_BASKET_KEY, JSON.stringify(basket))
  window.dispatchEvent(new Event(QUOTE_BASKET_EVENT))
  return basket
}

export function getQuoteBasket(): QuoteItem[] {
  if (typeof window === "undefined") return []

  try {
    const stored = localStorage.getItem(QUOTE_BASKET_KEY)
    const parsed = stored ? JSON.parse(stored) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function addToQuoteBasket(item: QuoteItem): QuoteItem[] {
  const basket = getQuoteBasket()
  const existing = basket.find((i) => i.id === item.id)

  if (existing) {
    existing.quantity += item.quantity
    if (!existing.sourceProject && item.sourceProject) {
      existing.sourceProject = item.sourceProject
    }
  } else {
    basket.push(item)
  }

  return persist(basket)
}

export function addProjectToQuoteBasket(items: QuoteItem[]): QuoteItem[] {
  let basket = getQuoteBasket()
  for (const item of items) {
    basket = addToQuoteBasket(item)
  }
  return persist(basket)
}

export function removeFromQuoteBasket(id: string): QuoteItem[] {
  const basket = getQuoteBasket().filter((item) => item.id !== id)
  return persist(basket)
}

export function updateQuoteQuantity(id: string, quantity: number): QuoteItem[] {
  const basket = getQuoteBasket()
  const item = basket.find((i) => i.id === id)

  if (item) {
    if (quantity <= 0) {
      return removeFromQuoteBasket(id)
    }
    item.quantity = quantity
    return persist(basket)
  }

  return basket
}

export function clearQuoteBasket(): void {
  localStorage.removeItem(QUOTE_BASKET_KEY)
  window.dispatchEvent(new Event(QUOTE_BASKET_EVENT))
}

export function getQuoteBasketCount(): number {
  return getQuoteBasket().length
}

function formatItemLine(item: QuoteItem, index: number): string {
  const unit = item.unit ? ` (${item.unit})` : ""
  const cents = getItemPriceCents(item)
  const price =
    cents !== null ? ` — ${formatKsh(cents)}` : " — price on quotation"
  return `${index}. ${item.name} — Qty ${item.quantity}${unit}${price}`
}

export function generateWhatsAppMessage(items: QuoteItem[]): string {
  const firstProject = items[0]?.sourceProject ?? null
  const allFromOneProject =
    items.length > 0 &&
    firstProject !== null &&
    items.every((item) => item.sourceProject === firstProject)

  const lines = items.map((item, index) => {
    const line = formatItemLine(item, index + 1)
    if (!allFromOneProject && item.sourceProject) {
      return `${line} (for ${item.sourceProject})`
    }
    return line
  })

  const heading = allFromOneProject
    ? `I would like a quotation for the products needed for the ${firstProject}:`
    : "I would like a quotation for:"

  const message = `Hello Abilahome Electronics,

${heading}

${lines.join("\n")}

Please provide a quotation and advise on availability and next steps.

Thank you.`

  return encodeURIComponent(message)
}

export function getWhatsAppLink(items: QuoteItem[]): string {
  const message = generateWhatsAppMessage(items)
  const phoneNumber = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "254XXXXXXXXXX"
  return `https://wa.me/${phoneNumber}?text=${message}`
}

export function getWhatsAppBaseLink(): string {
  const phoneNumber = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "254XXXXXXXXXX"
  return `https://wa.me/${phoneNumber}`
}

export function getWhatsAppLinkWithMessage(message: string): string {
  const phoneNumber = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "254XXXXXXXXXX"
  return `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`
}
