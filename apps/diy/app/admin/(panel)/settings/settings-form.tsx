"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Alert, AlertDescription } from "@workspace/ui/components/alert"
import { UniversalForm } from "@workspace/ui/components/form"
import { updateSettings, type SettingsInput } from "./actions"

export function SettingsForm({
  settings,
}: {
  settings: SettingsInput
}) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [values, setValues] = useState<Record<string, unknown>>({
    shopAddress: settings.shopAddress ?? "",
    openingHours: settings.openingHours ?? "",
    whatsappQuotes: settings.whatsappQuotes ?? "",
    paymentMethods: settings.paymentMethods ?? "",
  })

  const handleChange = (name: string, value: unknown) => {
    setErrors((prev) => {
      if (!prev[name]) return prev
      const next = { ...prev }
      delete next[name]
      return next
    })
    setValues((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = (source: Record<string, unknown>) => {
    setErrors({})
    setFormError(null)
    const input: SettingsInput = {
      shopAddress: String(source.shopAddress ?? ""),
      openingHours: String(source.openingHours ?? ""),
      whatsappQuotes: String(source.whatsappQuotes ?? ""),
      paymentMethods: String(source.paymentMethods ?? ""),
    }

    startTransition(async () => {
      const result = await updateSettings(input)
      if (result.ok) {
        router.refresh()
        return
      }
      setErrors(result.fieldErrors ?? {})
      setFormError(
        result.error ?? "Check the highlighted fields and try saving again.",
      )
    })
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
      <UniversalForm
        title="Shop details"
        mode="edit"
        isLoading={isPending}
        values={values}
        errors={errors}
        onChange={handleChange}
        onSubmit={handleSubmit}
        primaryLabel="Save settings"
        formClassName="w-full"
        sections={[
          {
            id: "shop",
            title: "Shop details",
            description:
              "Shown on the storefront footer and used when quoting delivery.",
            columns: 4,
            fields: [
              {
                name: "shopAddress",
                label: "Shop address",
                type: "textarea",
                rows: 2,
                colSpan: 4,
                placeholder: "Physical address customers collect from",
              },
              {
                name: "openingHours",
                label: "Opening hours",
                type: "text",
                colSpan: 2,
                placeholder: "Mon–Fri 8am–5pm · Sat 9am–1pm",
              },
              {
                name: "whatsappQuotes",
                label: "Quotes WhatsApp number",
                type: "text",
                colSpan: 2,
                helperText:
                  "Digits only, e.g. 0712345678. Blank falls back to the site default.",
              },
              {
                name: "paymentMethods",
                label: "Payment methods",
                type: "textarea",
                rows: 2,
                colSpan: 4,
                placeholder: "M-Pesa · Bank transfer · Card on invoice",
              },
            ],
          },
        ]}
      >
        {formError ? (
          <Alert variant="destructive" className="mb-4">
            <AlertDescription>{formError}</AlertDescription>
          </Alert>
        ) : null}
      </UniversalForm>
    </div>
  )
}
