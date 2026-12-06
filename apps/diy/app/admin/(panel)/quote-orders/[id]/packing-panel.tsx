"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Alert, AlertDescription } from "@workspace/ui/components/alert"
import { Button } from "@workspace/ui/components/button"
import { Checkbox } from "@workspace/ui/components/checkbox"
import { updateQuoteOrderPacking } from "../actions"

interface PackingLine {
  productId: string
  name: string
  quantity: number
  unit: string | null
}

interface PackingPanelProps {
  orderId: string
  lines: PackingLine[]
  packedProductIds: string[]
  packingStarted: boolean
  isPaid: boolean
}

export function PackingPanel({
  orderId,
  lines,
  packedProductIds,
  packingStarted,
  isPaid,
}: PackingPanelProps) {
  const router = useRouter()
  const [selected, setSelected] = useState<Set<string>>(
    () => new Set(packedProductIds),
  )
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  const toggle = (productId: string, checked: boolean) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (checked) next.add(productId)
      else next.delete(productId)
      return next
    })
    setSaved(null)
    setError(null)
  }

  const handleSave = () => {
    setError(null)
    setSaved(null)
    const ids = lines
      .map((line) => line.productId)
      .filter((id) => selected.has(id))
    startTransition(async () => {
      const result = await updateQuoteOrderPacking(orderId, ids)
      if (!result.ok) {
        setError(result.error ?? "Could not save packing list.")
        return
      }
      setSaved("Packing list saved.")
      router.refresh()
    })
  }

  const packedCount = lines.filter((line) => selected.has(line.productId)).length

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        {packingStarted || packedCount > 0
          ? `${packedCount} of ${lines.length} line${lines.length === 1 ? "" : "s"} marked packed.`
          : "Packing not started."}{" "}
        {isPaid ? (
          <span className="font-medium text-emerald-700">Order is paid.</span>
        ) : (
          <span className="font-medium text-amber-700">
            Not paid — do not release the parcel until payment is confirmed.
          </span>
        )}
      </p>

      {lines.length === 0 ? (
        <p className="text-sm text-muted-foreground">No line items.</p>
      ) : (
        <ul className="space-y-2">
          {lines.map((line) => {
            const checked = selected.has(line.productId)
            return (
              <li
                key={line.productId}
                className="flex items-start gap-3 rounded-lg border border-border p-3"
              >
                <Checkbox
                  id={`pack-${line.productId}`}
                  checked={checked}
                  onCheckedChange={(value) =>
                    toggle(line.productId, value === true)
                  }
                  disabled={isPending}
                  className="mt-0.5"
                />
                <label
                  htmlFor={`pack-${line.productId}`}
                  className="min-w-0 flex-1 cursor-pointer text-sm"
                >
                  <span className="font-medium">{line.name}</span>
                  <span className="block text-muted-foreground">
                    Qty {line.quantity}
                    {line.unit ? ` (${line.unit})` : ""}
                    {checked ? " · packed" : " · not packed"}
                  </span>
                </label>
              </li>
            )
          })}
        </ul>
      )}

      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
      {saved ? (
        <Alert>
          <AlertDescription>{saved}</AlertDescription>
        </Alert>
      ) : null}

      <Button
        variant="outline"
        className="w-full"
        onClick={handleSave}
        loading={isPending}
        disabled={isPending}
      >
        Save packing list
      </Button>
    </div>
  )
}
