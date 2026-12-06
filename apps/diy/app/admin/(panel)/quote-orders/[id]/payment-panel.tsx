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
import { PAYMENT_MODES, paymentModeLabel } from "@/lib/payment-modes"
import { formatKsh } from "@/lib/money"
import { recordQuoteOrderPayment } from "../actions"

interface PaymentPanelProps {
  orderId: string
  totalCents: number
  isPaid: boolean
  paidAt: Date | null
  paymentMode: string | null
  paymentCode: string | null
}

export function PaymentPanel({
  orderId,
  totalCents,
  isPaid,
  paidAt,
  paymentMode,
  paymentCode,
}: PaymentPanelProps) {
  const router = useRouter()
  const [mode, setMode] = useState(paymentMode ?? "M-Pesa")
  const [code, setCode] = useState(paymentCode ?? "")
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  const handleSave = () => {
    setError(null)
    setSaved(null)
    startTransition(async () => {
      const result = await recordQuoteOrderPayment(orderId, { mode, code })
      if (!result.ok) {
        setError(result.error ?? "Could not record payment.")
        return
      }
      setSaved("Payment recorded.")
      router.refresh()
    })
  }

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-border bg-muted/40 p-3 text-sm">
        <p>
          <span className="text-muted-foreground">Status:</span>{" "}
          <strong>
            {isPaid
              ? `Paid ${paidAt ? paidAt.toLocaleString("en-KE") : ""}`
              : `Not paid · due ${formatKsh(totalCents)}`}
          </strong>
        </p>
        <p className="mt-1">
          <span className="text-muted-foreground">Mode:</span>{" "}
          {paymentModeLabel(paymentMode)}
          {paymentCode ? ` · code ${paymentCode}` : ""}
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="payment-mode">Mode of payment</Label>
        <Select
          value={mode}
          onValueChange={setMode}
          disabled={isPending}
        >
          <SelectTrigger id="payment-mode" className="w-full">
            <SelectValue placeholder="Select mode" />
          </SelectTrigger>
          <SelectContent>
            {PAYMENT_MODES.map((item) => (
              <SelectItem key={item} value={item}>
                {item}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="payment-code">
          Payment code <span className="text-muted-foreground">(optional)</span>
        </Label>
        <Input
          id="payment-code"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          placeholder="e.g. M-Pesa ref / bank slip"
          disabled={isPending}
          maxLength={120}
        />
      </div>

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
        className="w-full bg-brand text-white hover:bg-brand/90"
        onClick={handleSave}
        loading={isPending}
        disabled={isPending}
      >
        {isPaid ? "Update payment details" : "Record payment"}
      </Button>
    </div>
  )
}
