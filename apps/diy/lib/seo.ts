const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"

export function absoluteUrl(path: string): string {
  return new URL(path, siteUrl).toString()
}

export function siteMeta() {
  return {
    siteName: "Abilahome Electronics",
    url: siteUrl,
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
  const { siteName, url } = siteMeta()
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: siteName,
    url: absoluteUrl("/"),
    ...(url ? { sameAs: [absoluteUrl("/")] } : {}),
  }
}

export function productJsonLd(product: {
  name: string
  description: string
  image: string[]
  url: string
  priceCents?: number | null
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    image: product.image,
    url: absoluteUrl(product.url),
    ...(product.priceCents != null && Number.isFinite(product.priceCents)
      ? {
          offers: {
            "@type": "Offer",
            price: (product.priceCents / 100).toFixed(2),
            priceCurrency: "KES",
            // Quote-first catalog: price is indicative; availability means
            // "available to request a quotation", not checkout stock.
            availability: "https://schema.org/PreOrder",
            url: absoluteUrl(product.url),
          },
        }
      : {}),
  }
}

export function jsonLdScript(data: unknown) {
  return JSON.stringify(data)
}
