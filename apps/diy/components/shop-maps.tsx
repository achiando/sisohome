import { MapPin } from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { getShopMapsLinks } from "@/lib/shop-maps"

/**
 * Shop Google Maps link strip.
 * Renders nothing until NEXT_PUBLIC_SHOP_MAPS_URL is set in env.
 */
export function ShopMaps({ className = "" }: { className?: string }) {
  const links = getShopMapsLinks()
  if (links.length === 0) return null

  return (
    <section
      className={`rounded-2xl border bg-muted/40 p-4 sm:p-6 ${className}`.trim()}
      aria-label="Shop location"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <MapPin className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold sm:text-lg">
              Visit our shop
            </h2>
            <p className="text-sm text-muted-foreground">
              Open the location in Google Maps
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          {links.map((link) => (
            <a
              key={link.url}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Button variant="outline" size="md">
                {link.label}
              </Button>
            </a>
          ))}
        </div>
      </div>
    </section>
  )
}
