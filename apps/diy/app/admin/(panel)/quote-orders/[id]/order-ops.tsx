"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Alert, AlertDescription } from "@workspace/ui/components/alert"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import {
  updateQuoteOrderDispatch,
  updateQuoteOrderInternalNotes,
} from "../actions"

interface OrderOpsPanelProps {
  orderId: string
  waybillNumber: string | null
  courierPartner: string | null
  internalNotes: string | null
  partners: { id: string; name: string }[]
}

export function OrderOpsPanel({
  orderId,
  waybillNumber,
  courierPartner,
  internalNotes,
  partners,
}: OrderOpsPanelProps) {
  const router = useRouter()
  const [waybill, setWaybill] = useState(waybillNumber ?? "")
  const [partner, setPartner] = useState(courierPartner ?? "")
  const [notes, setNotes] = useState(internalNotes ?? "")
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  const handleDispatch = (dispatch: boolean) => {
    setError(null)
    setSaved(null)
    startTransition(async () => {
      const result = await updateQuoteOrderDispatch(orderId, {
        waybillNumber: waybill,
        courierPartner: partner,
        dispatch,
      })
      if (!result.ok) {
        setError(result.error ?? "Could not update dispatch details.")
        return
      }
      setSaved(dispatch ? "Marked as dispatched." : "Dispatch details saved.")
      router.refresh()
    })
  }

  const handleNotes = () => {
    setError(null)
    setSaved(null)
    startTransition(async () => {
      const result = await updateQuoteOrderInternalNotes(orderId, notes)
      if (!result.ok) {
        setError(result.error ?? "Could not save notes.")
        return
      }
      setSaved("Internal notes saved.")
      router.refresh()
    })
  }

  return (
    <div className="space-y-6">
      <section aria-labelledby="ops-dispatch-heading" className="space-y-4">
        <div>
          <h2 id="ops-dispatch-heading" className="text-lg font-semibold">
            Delivery
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Waybill and courier partner. These appear on the order record.
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="ops-waybill">Tracking / waybill number</Label>
          <Input
            id="ops-waybill"
            value={waybill}
            onChange={(event) => setWaybill(event.target.value)}
            placeholder="e.g. EC-123456789"
            disabled={isPending}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="ops-partner">Courier partner</Label>
          {partners.length > 0 ? (
            <Select
              value={partner || undefined}
              onValueChange={(value) => setPartner(value)}
              disabled={isPending}
            >
              <SelectTrigger id="ops-partner" className="w-full">
                <SelectValue placeholder="Select partner" />
              </SelectTrigger>
              <SelectContent>
                {partners.map((item) => (
                  <SelectItem key={item.id} value={item.name}>
                    {item.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <Input
              id="ops-partner"
              value={partner}
              onChange={(event) => setPartner(event.target.value)}
              placeholder="Partner name"
              disabled={isPending}
            />
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="primary"
            disabled={isPending}
            onClick={() => handleDispatch(true)}
          >
            Mark as dispatched
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() => handleDispatch(false)}
          >
            Save without dispatch
          </Button>
        </div>
      </section>

      <section aria-labelledby="ops-notes-heading" className="space-y-3">
        <div>
          <h2 id="ops-notes-heading" className="text-lg font-semibold">
            Internal notes
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Private to admins. Not shown to the customer.
          </p>
        </div>
        <Label htmlFor="ops-notes" className="sr-only">
          Internal notes
        </Label>
        <textarea
          id="ops-notes"
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          rows={4}
          maxLength={2000}
          disabled={isPending}
          placeholder="Follow-up call notes, payment reference, special handling…"
          className="min-h-28 w-full rounded-lg border border-line bg-white px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
        />
        <Button
          type="button"
          variant="outline"
          disabled={isPending}
          onClick={handleNotes}
        >
          Save notes
        </Button>
      </section>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {saved && !error && (
        <Alert>
          <AlertDescription>{saved}</AlertDescription>
        </Alert>
      )}
    </div>
  )
}
