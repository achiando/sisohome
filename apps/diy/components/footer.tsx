import Link from "next/link"
import { Button } from "@workspace/ui/components/button"
import { getAllCategories } from "@/lib/products"
import { getWhatsAppBaseLink } from "@/lib/quote-basket"
import { getPhoneDisplay, getPhoneTel } from "@/lib/contact"
import { CookieSettingsLink } from "@/components/cookie-settings-link"

const quickLinks = [
  { href: "/products", label: "Products" },
  { href: "/projects", label: "Projects" },
  { href: "/assistant", label: "Project Assistant" },
  { href: "/search", label: "Search" },
  { href: "/quote", label: "Your quote" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
]

const legalLinks = [
  { href: "/terms", label: "Terms" },
  { href: "/privacy", label: "Privacy" },
  { href: "/cookies", label: "Cookies" },
  { href: "/data", label: "Your data" },
]

export async function Footer() {
  const categories = await getAllCategories()
  const whatsappLink = getWhatsAppBaseLink()
  const phoneDisplay = getPhoneDisplay()
  const phoneTel = getPhoneTel()

  return (
    <footer className="mt-auto bg-ink text-cream">
      <div className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="space-y-4">
            <p className="font-heading text-lg font-bold tracking-tight">
              Abilahome <span className="text-brand">Electronics</span>
            </p>
            <p className="text-sm leading-relaxed text-cream/70">
              Tools, electronics components and project parts with practical
              project ideas — request a quotation when you know what you need.
            </p>
            <div className="flex flex-col gap-2 text-sm">
              {phoneTel && (
                <a
                  href={phoneTel}
                  className="font-semibold text-cta hover:underline"
                >
                  {phoneDisplay}
                </a>
              )}
              <a
                href={whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-cta hover:underline"
              >
                WhatsApp us
              </a>
              <a
                href="mailto:info@abilahome.com"
                className="text-cream/70 hover:text-cream"
              >
                info@abilahome.com
              </a>
            </div>
          </div>

          <div className="space-y-4">
            <h4 className="text-sm font-semibold text-cream">Products</h4>
            <ul className="space-y-2 text-sm">
              {categories.length > 0 ? (
                categories.slice(0, 6).map((category) => (
                  <li key={category.id}>
                    <Link
                      href={`/products/${category.slug}`}
                      className="text-cream/70 hover:text-cta"
                    >
                      {category.name}
                    </Link>
                  </li>
                ))
              ) : (
                <li>
                  <Link
                    href="/products"
                    className="text-cream/70 hover:text-cta"
                  >
                    All Products
                  </Link>
                </li>
              )}
            </ul>
          </div>

          <div className="space-y-4">
            <h4 className="text-sm font-semibold text-cream">Quick Links</h4>
            <ul className="space-y-2 text-sm">
              {quickLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-cream/70 hover:text-cta"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-4">
            <h4 className="text-sm font-semibold text-cream">Get a quote</h4>
            <p className="text-sm text-cream/70">
              Add products to your quote and send it on WhatsApp — we respond
              with a full quotation. Lab and institution quotes include eTIMS
              invoicing details.
            </p>
            <Link href="/quote">
              <Button
                variant="primary"
                size="md"
                className="w-full rounded-[10px] font-semibold"
              >
                Request a Quote
              </Button>
            </Link>
            <Link
              href="/assistant"
              className="block text-sm font-semibold text-cta hover:underline"
            >
              Try the Project Assistant →
            </Link>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-cream/15 pt-6 text-sm text-cream/60 md:flex-row md:items-center">
          <p className="font-heading font-semibold text-cream">
            Abilahome Electronics
          </p>
          <p>
            {legalLinks.map((link, i) => (
              <span key={link.href}>
                {i > 0 && <span className="mx-1.5">·</span>}
                <Link href={link.href} className="hover:text-cream">
                  {link.label}
                </Link>
              </span>
            ))}
            <span className="mx-1.5">·</span>
            <CookieSettingsLink className="hover:text-cream" />
          </p>
          <p>
            &copy; {new Date().getFullYear()} Abilahome Electronics. All rights
            reserved.
          </p>
        </div>
      </div>
    </footer>
  )
}
