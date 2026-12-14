/**
 * Canonical absolute site base for DIY SEO (canonicals, sitemap, robots, JSON-LD, OG).
 *
 * `NEXT_PUBLIC_SITE_URL` wins when set (no trailing slash).
 * Production falls back to https://abilahome.com — never localhost.
 * Local dev may set NEXT_PUBLIC_SITE_URL=http://localhost:3000 explicitly.
 */
const PRODUCTION_SITE_URL = "https://abilahome.com"

export function siteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim()
  if (raw) {
    return raw.replace(/\/+$/, "")
  }
  if (process.env.NODE_ENV === "production") {
    // Fail closed in production builds so we never ship localhost canonicals/sitemap.
    throw new Error(
      "NEXT_PUBLIC_SITE_URL is required in production (expected e.g. https://abilahome.com)"
    )
  }
  return PRODUCTION_SITE_URL
}

export function absoluteUrl(path: string): string {
  const base = siteUrl()
  const p = path.startsWith("/") ? path : `/${path}`
  return new URL(p, `${base}/`).toString()
}

export function siteMeta() {
  return {
    siteName: "Abilahome Electronics",
    url: siteUrl(),
    /** Absolute URL of the branded OG/share image (public/og). */
    ogImage: absoluteUrl("/og/abilahome-1200x630.png"),
  }
}

type Crumb = { name: string; path: string }

export function breadcrumbJsonLd(items: Crumb[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  }
}

export function organizationJsonLd() {
  const { siteName } = siteMeta()
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: siteName,
    url: absoluteUrl("/"),
    email: "info@abilahome.com",
  }
}

export function websiteJsonLd() {
  const { siteName } = siteMeta()
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteName,
    url: absoluteUrl("/"),
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${absoluteUrl("/search")}?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  }
}

export function productJsonLd(product: {
  name: string
  description: string
  image: string[]
  url: string
  priceCents?: number | null
}) {
  const seller = {
    "@type": "Organization",
    name: "Abilahome Electronics",
    url: absoluteUrl("/"),
  }
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    image: product.image,
    url: absoluteUrl(product.url),
    // Seller is the catalog operator — not a fabricated product manufacturer brand.
    ...(product.priceCents != null && Number.isFinite(product.priceCents)
      ? {
          offers: {
            "@type": "Offer",
            price: (product.priceCents / 100).toFixed(2),
            priceCurrency: "KES",
            // Shop catalog: listed price is final for the product; stock and
            // delivery are confirmed on WhatsApp before the contract forms.
            availability: "https://schema.org/InStock",
            url: absoluteUrl(product.url),
            seller,
          },
        }
      : {}),
  }
}

export function jsonLdScript(data: unknown) {
  return JSON.stringify(data)
}
