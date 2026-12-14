import { permanentRedirect } from "next/navigation"

/** Legacy URL — the cart page lives at /cart now. */
export default function CartRedirectPage() {
  permanentRedirect("/cart")
}
