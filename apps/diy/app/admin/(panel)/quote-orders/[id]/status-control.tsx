"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Alert, AlertDescription } from "@workspace/ui/components/alert"
import { Label } from "@workspace/ui/components/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { QUOTE_ORDER_STATUSES } from "@/lib/quote-order-status"
import { updateQuoteOrderStatus } from "../actions"

interface QuoteOrderStatusControlProps {
  orderId: string
  status: string
}

const STATUS_LABELS: Record<string, string> = {
  NEW: "New",
  CONTACTED: "Contacted",
  QUOTED: "Quoted",
  CONVERTED: "Converted",
  CLOSED: "Closed",
}

export function QuoteOrderStatusControl({
  orderId,
  status,
}: QuoteOrderStatusControlProps) {
  const router = useRouter()
  const [value, setValue] = useState(status)
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  const handleChange = (next: string) => {
    setValue(next)
    setError(null)
    startTransition(async () => {
      const result = await updateQuoteOrderStatus(orderId, next)
      if (!result.ok) {
        setError(result.error ?? "Could not update status.")
        setValue(status)
        return
      }
      router.refresh()
    })
  }

  return (
    <div className="space-y-2">
      <Label htmlFor="quote-status">Status</Label>
      <Select value={value} onValueChange={handleChange} disabled={isPending}>
        <SelectTrigger id="quote-status" className="w-full sm:w-56">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {QUOTE_ORDER_STATUSES.map((option) => (
            <SelectItem key={option} value={option}>
              {STATUS_LABELS[option] ?? option}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {isPending && (
        <p className="text-sm text-muted-foreground">Updating…</p>
      )}
    </div>
  )
}
