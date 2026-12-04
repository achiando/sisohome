import { MessageCircle, Phone } from "lucide-react"
import { getWhatsAppBaseLink } from "@/lib/quote-basket"
import { getPhoneDisplay, getPhoneTel } from "@/lib/contact"

const message = "Can't find a part? We'll source it."

export function AnnouncementBar() {
  const phoneDisplay = getPhoneDisplay()
  const phoneTel = getPhoneTel()
  const whatsappLink = getWhatsAppBaseLink()

  return (
    <div className="bg-ink text-cream">
      <div className="mx-auto flex min-h-9 max-w-[1200px] items-center justify-between gap-4 px-4 text-xs sm:px-6">
        <p aria-live="polite" className="truncate font-medium">
          {message}
        </p>
        <div className="flex shrink-0 items-center gap-4">
          {phoneTel && (
            <a
              href={phoneTel}
              className="flex items-center gap-1.5 font-semibold text-cta hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cta focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
              aria-label={`Call us on ${phoneDisplay}`}
            >
              <Phone className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{phoneDisplay}</span>
              <span className="sm:hidden">Call</span>
            </a>
          )}
          <a
            href={whatsappLink}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 font-semibold text-cta hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cta focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
            aria-label="Chat with us on WhatsApp"
          >
            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">WhatsApp</span>
          </a>
        </div>
      </div>
    </div>
  )
}
