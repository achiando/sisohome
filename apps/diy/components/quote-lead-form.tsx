"use client"

import { useState, type FormEvent } from "react"
import { Alert, AlertDescription } from "@workspace/ui/components/alert"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import { Textarea } from "@workspace/ui/components/textarea"
import { clearQuoteBasket, type QuoteItem } from "@/lib/quote-basket"

interface QuoteLeadFormProps {
  items: QuoteItem[]
  onSaved?: (result: { reference: string; whatsappUrl: string }) => void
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

export function QuoteLeadForm({ items, onSaved }: QuoteLeadFormProps) {
  const [name, setName] = useState("")
  const [address, setAddress] = useState("")
  const [phone, setPhone] = useState("")
  const [notes, setNotes] = useState("")
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSubmitting) return

    setFieldErrors({})
    setFormError(null)

    const trimmedName = name.trim()
    const trimmedAddress = address.trim()
    const trimmedPhone = phone.trim()
    const trimmedNotes = notes.trim()

    const localErrors: Record<string, string> = {}
    if (trimmedName.length < 2) localErrors.name = "Enter your name."
    if (trimmedAddress.length < 5) {
      localErrors.address = "Enter a delivery or collection address."
    }
    if (trimmedPhone.replace(/\D/g, "").length < 9) {
      localErrors.phone = "Enter a valid phone number."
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
          address: trimmedAddress,
          phone: trimmedPhone,
          notes: trimmedNotes || undefined,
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

      clearQuoteBasket()
      onSaved?.({
        reference: data.order.reference,
        whatsappUrl: data.whatsappUrl,
      })

      window.open(data.whatsappUrl, "_blank", "noopener,noreferrer")
    } catch {
      setFormError(
        "Network error — your quote was not saved and WhatsApp was not opened. Please retry.",
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div>
        <h2 className="text-lg font-semibold">Your details</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          We save your quote first, then open WhatsApp with the full list.
        </p>
      </div>

      {formError && (
        <Alert variant="destructive">
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      )}

      <div className="space-y-2">
        <Label htmlFor="quote-name">Name</Label>
        <Input
          id="quote-name"
          name="name"
          autoComplete="name"
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
          state={fieldErrors.name ? "error" : "default"}
          aria-invalid={Boolean(fieldErrors.name)}
          placeholder="Your full name"
        />
        {fieldErrors.name && (
          <p className="text-sm text-destructive" role="alert">
            {fieldErrors.name}
          </p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="quote-address">Address</Label>
        <Textarea
          id="quote-address"
          name="address"
          autoComplete="street-address"
          required
          rows={2}
          value={address}
          onChange={(event) => setAddress(event.target.value)}
          aria-invalid={Boolean(fieldErrors.address)}
          placeholder="Delivery or collection location"
        />
        {fieldErrors.address && (
          <p className="text-sm text-destructive" role="alert">
            {fieldErrors.address}
          </p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="quote-phone">Phone</Label>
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
          placeholder="+254 7xx xxx xxx"
        />
        {fieldErrors.phone && (
          <p className="text-sm text-destructive" role="alert">
            {fieldErrors.phone}
          </p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="quote-notes">Notes (optional)</Label>
        <Textarea
          id="quote-notes"
          name="notes"
          rows={2}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          aria-invalid={Boolean(fieldErrors.notes)}
          placeholder="Timeline, project details, questions…"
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

      <Button
        type="submit"
        variant="primary"
        size="lg"
        className="w-full"
        loading={isSubmitting}
        disabled={isSubmitting}
      >
        {isSubmitting ? "Saving quote…" : "Save & Continue to WhatsApp"}
      </Button>

      <p className="text-xs text-muted-foreground">
        Your quote is saved for our team first. WhatsApp only opens after a
        successful save. Nothing is ordered or paid online.
      </p>
    </form>
  )
}
