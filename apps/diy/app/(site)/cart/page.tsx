import type { Metadata } from "next"
import { CartClient } from "./cart-client"

export const metadata: Metadata = {
  title: "Your Cart",
  description:
    "Review your selected products and place your order via WhatsApp.",
  alternates: { canonical: "/cart" },
  robots: { index: false },
}

export default function CartPage() {
  return <CartClient />
}
