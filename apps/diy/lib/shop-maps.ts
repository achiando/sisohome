export interface ShopMapsLink {
  label: string
  url: string
}

function rawEnv(name: string): string {
  return process.env[name]?.trim() || ""
}

function isMapsUrl(value: string): boolean {
  try {
    const url = new URL(value)
    if (url.protocol !== "https:" && url.protocol !== "http:") return false
    const host = url.hostname.toLowerCase()
    return (
      host === "maps.app.goo.gl" ||
      host === "goo.gl" ||
      host === "maps.google.com" ||
      host === "www.google.com" ||
      host === "google.com" ||
      host.endsWith(".google.com") ||
      host.endsWith(".google.co.ke") ||
      host === "maps.app.goo.gl"
    )
  } catch {
    return false
  }
}

/**
 * Shop location links from env (Google Maps only).
 * Example:
 *   NEXT_PUBLIC_SHOP_MAPS_URL=https://maps.app.goo.gl/xxxx
 *   NEXT_PUBLIC_SHOP_MAPS_LABEL=Our shop on Google Maps
 * Optional second link: NEXT_PUBLIC_SHOP_MAPS_URL_2 / _LABEL_2
 * Hidden when unset — never invent addresses.
 */
export function getShopMapsLinks(): ShopMapsLink[] {
  const links: ShopMapsLink[] = []

  const pairs: Array<{ url: string; label: string }> = [
    {
      url: rawEnv("NEXT_PUBLIC_SHOP_MAPS_URL"),
      label: rawEnv("NEXT_PUBLIC_SHOP_MAPS_LABEL") || "Find us on Google Maps",
    },
    {
      url: rawEnv("NEXT_PUBLIC_SHOP_MAPS_URL_2"),
      label: rawEnv("NEXT_PUBLIC_SHOP_MAPS_LABEL_2") || "Second location on Google Maps",
    },
  ]

  for (const pair of pairs) {
    if (!pair.url || !isMapsUrl(pair.url)) continue
    links.push({ label: pair.label, url: pair.url })
  }

  return links
}
