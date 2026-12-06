"use client"

import Link from "next/link"
import { useState, type FormEvent } from "react"
import { Alert, AlertDescription } from "@workspace/ui/components/alert"
import { Button } from "@workspace/ui/components/button"
import { Checkbox } from "@workspace/ui/components/checkbox"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import { RadioGroup, RadioGroupItem } from "@workspace/ui/components/radio-group"
import { Textarea } from "@workspace/ui/components/textarea"
import { clearQuoteBasket, type QuoteItem } from "@/lib/quote-basket"
import {
  QUOTE_ORG_TYPES,
  type QuoteDeliveryMethod,
  type QuoteFor,
  type QuoteOrgType,
} from "@/lib/quote-order-shared"

interface QuoteLeadFormProps {
  items: QuoteItem[]
  onSaved?: (result: {
    reference: string
    whatsappUrl: string
    emailHref: string
    snapshot: {
      name: string
      phone: string
      email: string | null
      companyName: string | null
      kraPin: string | null
      deliveryLabel: string
      receivingTown: string | null
      subtotalCents: number
      items: Array<{
        name: string
        quantity: number
        price: string | null
        lineTotal: string | null
      }>
    }
  }) => void
}

interface ApiSuccess {
  success: true
  order: { id: string; reference: string }
  whatsappUrl: string
}

interface ApiFailure {
  success: false
  error?: string
  fieldErrors?: Record<string, string>
}

const DELIVERY_COPY: Record<QuoteDeliveryMethod, { title: string; blurb: string }> = {
  collect: {
    title: "Collect from our shop",
    blurb: "Open the shop location in Google Maps when you need directions.",
  },
  delivery: {
    title: "Countrywide delivery",
    blurb: "Through our courier partners · prepaid",
  },
}

export function QuoteLeadForm({ items, onSaved }: QuoteLeadFormProps) {
  const [quoteFor, setQuoteFor] = useState<QuoteFor>("individual")
  const [name, setName] = useState("")
  const [phone, setPhone] = useState("")
  const [email, setEmail] = useState("")
  const [companyName, setCompanyName] = useState("")
  const [kraPin, setKraPin] = useState("")
  const [orgType, setOrgType] = useState<QuoteOrgType | "">("")
  const [businessEmail, setBusinessEmail] = useState("")
  const [lpoNumber, setLpoNumber] = useState("")
  const [needPdf, setNeedPdf] = useState(false)
  const [townAddress, setTownAddress] = useState("")
  const [deliveryMethod, setDeliveryMethod] = useState<QuoteDeliveryMethod>("delivery")
  const [receivingTown, setReceivingTown] = useState("")
  const [receiverPhone, setReceiverPhone] = useState("")
  const [notes, setNotes] = useState("")
  const [consent, setConsent] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const isCompany = quoteFor === "company" || quoteFor === "institution"
  const isDelivery = deliveryMethod === "delivery"

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSubmitting) return

    setFieldErrors({})
    setFormError(null)

    const trimmedName = name.trim()
    const trimmedPhone = phone.trim()
    const trimmedEmail = email.trim()
    const trimmedNotes = notes.trim()
    const trimmedTown = townAddress.trim()
    const trimmedReceiving = receivingTown.trim()
    const trimmedReceiverPhone = receiverPhone.trim()
    const trimmedCompany = companyName.trim()
    const trimmedKra = kraPin.trim()
    const trimmedBusinessEmail = businessEmail.trim()
    const trimmedLpo = lpoNumber.trim()

    // Lead address: company town, delivery receiving town, or collect placeholder.
    const address = isCompany
      ? trimmedTown
      : isDelivery
        ? trimmedReceiving
        : "Collect from our shop"

    const details = {
      quoteFor,
      email: trimmedEmail || null,
      companyName: isCompany ? trimmedCompany : null,
      kraPin: isCompany ? trimmedKra : null,
      orgType: isCompany && orgType ? orgType : null,
      businessEmail: isCompany ? trimmedBusinessEmail : null,
      lpoNumber: isCompany && trimmedLpo ? trimmedLpo : null,
      needPdf: isCompany ? needPdf : false,
      deliveryMethod,
      receivingTown: isDelivery ? trimmedReceiving : null,
      receiverPhone: isDelivery ? trimmedReceiverPhone : null,
    }

    const localErrors: Record<string, string> = {}
    if (trimmedName.length < 2) localErrors.name = "Enter your name."
    if (trimmedPhone.replace(/\D/g, "").length < 9) {
      localErrors.phone = "Enter a valid phone number."
    }
    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      localErrors.email = "Enter a valid email address."
    }
    if (isCompany) {
      if (trimmedTown.length < 5) {
        localErrors.address = "Enter the town / physical address."
      }
      if (trimmedCompany.length < 2) {
        localErrors.companyName = "Enter the registered business name."
      }
      if (trimmedKra.length < 5) {
        localErrors.kraPin = "Enter a valid KRA PIN (e.g. P000000000X)."
      }
      if (!orgType) localErrors.orgType = "Choose an organisation type."
      if (
        !trimmedBusinessEmail ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedBusinessEmail)
      ) {
        localErrors.businessEmail = "Enter a valid business email for the invoice."
      }
    }
    if (isDelivery) {
      if (trimmedReceiving.length < 2) {
        localErrors.receivingTown = "Enter the receiving town / county."
      }
      if (trimmedReceiverPhone.replace(/\D/g, "").length < 9) {
        localErrors.receiverPhone = "Enter a valid receiver phone number."
      }
    }
    if (!consent) {
      localErrors.consent =
        "Tick the consent box so we can save your details and prepare the quote."
    }

    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors)
      return
    }

    setIsSubmitting(true)
    try {
      const response = await fetch("/api/quote-orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmedName,
          address,
          phone: trimmedPhone,
          notes: trimmedNotes || undefined,
          consent: true,
          details,
          items: items.map((item) => ({
            productId: item.id,
            quantity: item.quantity,
            sourceProject: item.sourceProject || undefined,
          })),
        }),
      })

      const data = (await response.json().catch(() => null)) as
        | ApiSuccess
        | ApiFailure
        | null

      if (!response.ok || !data || data.success !== true) {
        const failure = data as ApiFailure | null
        setFieldErrors(failure?.fieldErrors ?? {})
        setFormError(
          failure?.error ||
            "Could not save your quote. Nothing was sent on WhatsApp — please retry.",
        )
        return
      }

      // Build email fallback + confirmation snapshot before clearing basket.
      const productLines = items.map((item, index) => {
        const lineTotal =
          item.priceCents != null
            ? `KSh ${(item.priceCents * item.quantity).toLocaleString("en-KE")}`
            : null
        return `${index + 1}. ${item.name} — Qty ${item.quantity}${
          lineTotal ? ` — ${lineTotal}` : ""
        }`
      })
      const subtotal = items.reduce((sum, item) => {
        return item.priceCents != null ? sum + item.priceCents * item.quantity : sum
      }, 0)
      const subject = `Quote request ${data.order.reference}`
      const body = [
        `Hello Abilahome Electronics,`,
        ``,
        `Please send a quotation for (Ref: ${data.order.reference}):`,
        ``,
        `Name: ${trimmedName}`,
        `Phone: ${trimmedPhone}`,
        trimmedEmail ? `Email: ${trimmedEmail}` : null,
        ``,
        `Products`,
        ...productLines,
        ``,
        `Estimated subtotal: KSh ${subtotal.toLocaleString("en-KE")}`,
        ``,
        `Thank you.`,
      ]
        .filter((line): line is string => line !== null)
        .join("\n")
      const emailHref = `mailto:info@abilahome.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`

      const whatsappUrl = data.whatsappUrl
      clearQuoteBasket()

      onSaved?.({
        reference: data.order.reference,
        whatsappUrl,
        emailHref,
        snapshot: {
          name: trimmedName,
          phone: trimmedPhone,
          email: trimmedEmail || null,
          companyName: details.companyName,
          kraPin: details.kraPin,
          deliveryLabel:
            deliveryMethod === "collect"
              ? "Collect from our shop"
              : `Countrywide delivery${trimmedReceiving ? ` · ${trimmedReceiving}` : ""}`,
          receivingTown: details.receivingTown,
          subtotalCents: subtotal,
          items: items.map((item) => ({
            name: item.name,
            quantity: item.quantity,
            price: item.price,
            lineTotal:
              item.priceCents != null
                ? `KSh ${(item.priceCents * item.quantity).toLocaleString("en-KE")}`
                : null,
          })),
        },
      })

      window.open(whatsappUrl, "_blank", "noopener,noreferrer")
    } catch {
      setFormError(
        "Network error — your quote was not saved and WhatsApp was not opened. Please retry.",
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      {formError && (
        <Alert variant="destructive">
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      )}

      {/* Audience */}
      <section aria-labelledby="quote-audience-heading" className="space-y-3">
        <h2 id="quote-audience-heading" className="text-lg font-bold">
          Who is this quote for?
        </h2>
        <RadioGroup
          orientation="horizontal"
          value={quoteFor}
          onValueChange={(value) => {
            if (
              value === "individual" ||
              value === "company" ||
              value === "institution"
            ) {
              setQuoteFor(value)
            }
          }}
          aria-label="Who is this quote for"
          className="flex flex-wrap gap-3"
        >
          <label
            className={[
              "flex min-h-11 flex-1 cursor-pointer items-center gap-3 rounded-[10px] border px-4 py-3 text-sm transition-colors",
              quoteFor === "individual"
                ? "border-brand bg-brand-tint"
                : "border-line bg-white",
            ].join(" ")}
          >
            <RadioGroupItem value="individual" id="quote-for-individual" />
            <span className="font-semibold">Individual</span>
          </label>
          <label
            className={[
              "flex min-h-11 flex-1 cursor-pointer items-center gap-3 rounded-[10px] border px-4 py-3 text-sm transition-colors",
              quoteFor === "company"
                ? "border-brand bg-brand-tint"
                : "border-line bg-white",
            ].join(" ")}
          >
            <RadioGroupItem value="company" id="quote-for-company" />
            <span className="font-semibold">Company</span>
          </label>
          <label
            className={[
              "flex min-h-11 flex-1 cursor-pointer items-center gap-3 rounded-[10px] border px-4 py-3 text-sm transition-colors",
              quoteFor === "institution"
                ? "border-brand bg-brand-tint"
                : "border-line bg-white",
            ].join(" ")}
          >
            <RadioGroupItem value="institution" id="quote-for-institution" />
            <span className="font-semibold">Institution</span>
          </label>
        </RadioGroup>
        {fieldErrors.quoteFor && (
          <p className="text-sm text-destructive" role="alert">
            {fieldErrors.quoteFor}
          </p>
        )}
      </section>

      {/* Your details */}
      <section aria-labelledby="quote-details-heading" className="space-y-4">
        <h2 id="quote-details-heading" className="text-lg font-bold">
          Your details
        </h2>

        <div className="space-y-2">
          <Label htmlFor="quote-name">Full name</Label>
          <Input
            id="quote-name"
            name="name"
            autoComplete="name"
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            state={fieldErrors.name ? "error" : "default"}
            aria-invalid={Boolean(fieldErrors.name)}
            placeholder="Your name"
          />
          {fieldErrors.name && (
            <p className="text-sm text-destructive" role="alert">
              {fieldErrors.name}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="quote-phone">Phone (WhatsApp)</Label>
          <Input
            id="quote-phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            required
            inputMode="tel"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            state={fieldErrors.phone ? "error" : "default"}
            aria-invalid={Boolean(fieldErrors.phone)}
            placeholder="+254 7__ ___ ___"
          />
          {fieldErrors.phone && (
            <p className="text-sm text-destructive" role="alert">
              {fieldErrors.phone}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="quote-email">Email</Label>
          <Input
            id="quote-email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            state={fieldErrors.email ? "error" : "default"}
            aria-invalid={Boolean(fieldErrors.email)}
            placeholder="you@example.com"
          />
          {fieldErrors.email && (
            <p className="text-sm text-destructive" role="alert">
              {fieldErrors.email}
            </p>
          )}
        </div>
      </section>

      {/* eTIMS — organisation only */}
      {isCompany && (
        <section
          aria-labelledby="quote-etims-heading"
          className="space-y-4 rounded-[14px] border border-line bg-white p-4 sm:p-5"
        >
          <div>
            <h2 id="quote-etims-heading" className="text-lg font-bold">
              {quoteFor === "institution"
                ? "Institution details for eTIMS"
                : "Company details for eTIMS"}
            </h2>
            <p className="mt-1 text-sm text-muted-warm">
              Your invoice is issued in your organisation&apos;s name and KRA PIN.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="quote-company">Registered business name</Label>
            <Input
              id="quote-company"
              name="companyName"
              autoComplete="organization"
              required
              value={companyName}
              onChange={(event) => setCompanyName(event.target.value)}
              state={fieldErrors.companyName ? "error" : "default"}
              aria-invalid={Boolean(fieldErrors.companyName)}
              placeholder="As registered with KRA"
            />
            {fieldErrors.companyName && (
              <p className="text-sm text-destructive" role="alert">
                {fieldErrors.companyName}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="quote-kra">KRA PIN</Label>
            <Input
              id="quote-kra"
              name="kraPin"
              required
              autoComplete="off"
              value={kraPin}
              onChange={(event) => setKraPin(event.target.value)}
              state={fieldErrors.kraPin ? "error" : "default"}
              aria-invalid={Boolean(fieldErrors.kraPin)}
              placeholder="e.g. P000000000X"
            />
            {fieldErrors.kraPin && (
              <p className="text-sm text-destructive" role="alert">
                {fieldErrors.kraPin}
              </p>
            )}
          </div>

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Organisation type</legend>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Organisation type">
              {QUOTE_ORG_TYPES.map((type) => (
                <label
                  key={type}
                  className={[
                    "flex min-h-11 cursor-pointer items-center gap-2 rounded-[10px] border px-3 py-2 text-sm",
                    orgType === type
                      ? "border-brand bg-brand-tint font-semibold"
                      : "border-line bg-white",
                  ].join(" ")}
                >
                  <input
                    type="radio"
                    name="orgType"
                    value={type}
                    checked={orgType === type}
                    onChange={() => setOrgType(type)}
                    className="sr-only"
                  />
                  {type}
                </label>
              ))}
            </div>
            {fieldErrors.orgType && (
              <p className="text-sm text-destructive" role="alert">
                {fieldErrors.orgType}
              </p>
            )}
          </fieldset>

          <div className="space-y-2">
            <Label htmlFor="quote-biz-email">Business email for invoice</Label>
            <Input
              id="quote-biz-email"
              name="businessEmail"
              type="email"
              autoComplete="email"
              inputMode="email"
              required
              value={businessEmail}
              onChange={(event) => setBusinessEmail(event.target.value)}
              state={fieldErrors.businessEmail ? "error" : "default"}
              aria-invalid={Boolean(fieldErrors.businessEmail)}
              placeholder="accounts@company.co.ke"
            />
            {fieldErrors.businessEmail && (
              <p className="text-sm text-destructive" role="alert">
                {fieldErrors.businessEmail}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="quote-town">Town / physical address</Label>
            <Input
              id="quote-town"
              name="townAddress"
              autoComplete="address-level2"
              required
              value={townAddress}
              onChange={(event) => setTownAddress(event.target.value)}
              state={fieldErrors.address ? "error" : "default"}
              aria-invalid={Boolean(fieldErrors.address)}
              placeholder="Nairobi, Industrial Area"
            />
            {fieldErrors.address && (
              <p className="text-sm text-destructive" role="alert">
                {fieldErrors.address}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="quote-lpo">LPO number (optional)</Label>
            <Input
              id="quote-lpo"
              name="lpoNumber"
              value={lpoNumber}
              onChange={(event) => setLpoNumber(event.target.value)}
              state={fieldErrors.lpoNumber ? "error" : "default"}
              aria-invalid={Boolean(fieldErrors.lpoNumber)}
              placeholder="If you have one"
            />
            {fieldErrors.lpoNumber && (
              <p className="text-sm text-destructive" role="alert">
                {fieldErrors.lpoNumber}
              </p>
            )}
          </div>

          <div className="flex items-start gap-3">
            <Checkbox
              id="quote-need-pdf"
              checked={needPdf}
              onCheckedChange={(checked) => setNeedPdf(checked === true)}
              aria-describedby="quote-need-pdf-desc"
            />
            <div className="space-y-1">
              <Label htmlFor="quote-need-pdf" className="cursor-pointer">
                I need a formal quotation PDF to raise an LPO
              </Label>
              <p id="quote-need-pdf-desc" className="text-xs text-muted-foreground">
                We attach a PDF quotation when you request one.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Delivery */}
      <section aria-labelledby="quote-delivery-heading" className="space-y-3">
        <h2 id="quote-delivery-heading" className="text-lg font-bold">
          Delivery
        </h2>
        <RadioGroup
          value={deliveryMethod}
          onValueChange={(value) => {
            if (value === "collect" || value === "delivery") {
              setDeliveryMethod(value)
            }
          }}
          aria-label="Delivery method"
          className="gap-3"
        >
          {(["collect", "delivery"] as const).map((method) => {
            const selected = deliveryMethod === method
            const copy = DELIVERY_COPY[method]
            return (
              <label
                key={method}
                className={[
                  "flex min-h-14 cursor-pointer items-center gap-3 rounded-[14px] border px-4 py-3 transition-colors",
                  selected ? "border-brand bg-brand-tint" : "border-line bg-white",
                ].join(" ")}
              >
                <RadioGroupItem value={method} id={`quote-delivery-${method}`} />
                <span className="text-sm">
                  <span className="font-semibold">{copy.title}</span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    {copy.blurb}
                  </span>
                </span>
              </label>
            )
          })}
        </RadioGroup>
        {fieldErrors.deliveryMethod && (
          <p className="text-sm text-destructive" role="alert">
            {fieldErrors.deliveryMethod}
          </p>
        )}

        {isDelivery && (
          <div className="space-y-4 rounded-[14px] border border-line bg-brand-tint p-4">
            <div className="flex flex-col gap-3">
              <b className="text-sm">How countrywide delivery works</b>
              {[
                "We confirm your parts and the courier charge on your quotation.",
                "You pay in advance. Delivery orders must be paid in advance.",
                "We hand your parcel to the courier partner and send you the details.",
              ].map((step, index) => (
                <div key={step} className="flex gap-2.5 text-[13px] leading-snug">
                  <span
                    aria-hidden="true"
                    className="flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full bg-brand text-xs font-bold text-white"
                  >
                    {index + 1}
                  </span>
                  <span>{step}</span>
                </div>
              ))}
              <p className="rounded-[10px] bg-ink px-3 py-2 text-[13px] font-semibold text-white">
                Delivery orders must be paid in advance.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="quote-receiving-town">Receiving town / county</Label>
              <Input
                id="quote-receiving-town"
                name="receivingTown"
                autoComplete="address-level2"
                required
                value={receivingTown}
                onChange={(event) => setReceivingTown(event.target.value)}
                state={fieldErrors.receivingTown ? "error" : "default"}
                aria-invalid={Boolean(fieldErrors.receivingTown)}
                placeholder="e.g. Kisumu"
              />
              {fieldErrors.receivingTown && (
                <p className="text-sm text-destructive" role="alert">
                  {fieldErrors.receivingTown}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="quote-receiver-phone">Receiver&apos;s phone</Label>
              <Input
                id="quote-receiver-phone"
                name="receiverPhone"
                type="tel"
                autoComplete="tel"
                required
                inputMode="tel"
                value={receiverPhone}
                onChange={(event) => setReceiverPhone(event.target.value)}
                state={fieldErrors.receiverPhone ? "error" : "default"}
                aria-invalid={Boolean(fieldErrors.receiverPhone)}
                placeholder="+254 7__ ___ ___"
              />
              {fieldErrors.receiverPhone && (
                <p className="text-sm text-destructive" role="alert">
                  {fieldErrors.receiverPhone}
                </p>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Notes */}
      <div className="space-y-2">
        <Label htmlFor="quote-notes">What are you building? (optional)</Label>
        <Textarea
          id="quote-notes"
          name="notes"
          rows={3}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          aria-invalid={Boolean(fieldErrors.notes)}
          placeholder="Tell us about your project"
        />
        {fieldErrors.notes && (
          <p className="text-sm text-destructive" role="alert">
            {fieldErrors.notes}
          </p>
        )}
      </div>

      {fieldErrors.items && (
        <p className="text-sm text-destructive" role="alert">
          {fieldErrors.items}
        </p>
      )}

      {/* Consent — required before we may store the lead (DPA 2019 s.29/32) */}
      <div className="space-y-2 rounded-[14px] border border-line bg-white p-4">
        <div className="flex items-start gap-3">
          <Checkbox
            id="quote-consent"
            checked={consent}
            onCheckedChange={(checked) => setConsent(checked === true)}
            aria-describedby="quote-consent-desc"
            aria-invalid={Boolean(fieldErrors.consent)}
          />
          <div className="space-y-1">
            <Label htmlFor="quote-consent" className="cursor-pointer">
              Save my details to prepare this quote
            </Label>
            <p id="quote-consent-desc" className="text-xs text-muted-foreground">
              We store your name, phone, address and quote items so a person
              can send you a quotation. Read the{" "}
              <Link
                href="/privacy"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-brand underline underline-offset-2"
              >
                privacy policy
              </Link>{" "}
              — you can{" "}
              <Link
                href="/data"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-brand underline underline-offset-2"
              >
                download or delete
              </Link>{" "}
              your data at any time.
            </p>
          </div>
        </div>
        {fieldErrors.consent && (
          <p className="text-sm text-destructive" role="alert">
            {fieldErrors.consent}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button
          type="submit"
          variant="primary"
          size="lg"
          className="flex-1"
          loading={isSubmitting}
          disabled={isSubmitting}
        >
          {isSubmitting ? "Saving quote…" : "Send quote on WhatsApp"}
        </Button>
        <p className="text-xs text-muted-foreground sm:max-w-[14rem] sm:self-center">
          Saved first, then WhatsApp opens. Nothing is ordered or paid online.
        </p>
      </div>
    </form>
  )
}
