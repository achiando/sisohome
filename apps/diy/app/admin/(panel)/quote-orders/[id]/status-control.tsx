"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Alert, AlertDescription } from "@workspace/ui/components/alert"
import { cn } from "@workspace/ui/lib/utils"
import {
  QUOTE_ORDER_STATUS_FLOW,
  quoteStatusLabel,
} from "@/lib/quote-order-status"
import { updateQuoteOrderStatus } from "../actions"

interface QuoteOrderStatusStepperProps {
  orderId: string
  status: string
}

/** Visual timeline + one-click advance for the order lifecycle. */
export function QuoteOrderStatusStepper({
  orderId,
  status,
}: QuoteOrderStatusStepperProps) {
  const router = useRouter()
  const [value, setValue] = useState(status)
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  const currentIndex = QUOTE_ORDER_STATUS_FLOW.findIndex(
    (item) => item === value,
  )

  const goTo = (next: string) => {
    if (next === value || isPending) return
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

  const nextStatus =
    currentIndex >= 0 && currentIndex < QUOTE_ORDER_STATUS_FLOW.length - 1
      ? QUOTE_ORDER_STATUS_FLOW[currentIndex + 1]
      : null
  const prevStatus =
    currentIndex > 0 ? QUOTE_ORDER_STATUS_FLOW[currentIndex - 1] : null

  return (
    <div className="space-y-3">
      <ol className="flex flex-wrap gap-2">
        {QUOTE_ORDER_STATUS_FLOW.map((step, index) => {
          const reached = currentIndex >= 0 && index <= currentIndex
          const current = step === value
          return (
            <li key={step}>
              <button
                type="button"
                disabled={isPending}
                onClick={() => goTo(step)}
                aria-current={current ? "step" : undefined}
                className={cn(
                  "min-h-10 rounded-full border px-3 text-xs font-semibold transition-colors sm:text-sm",
                  current
                    ? "border-brand bg-brand text-white"
                    : reached
                      ? "border-brand/40 bg-brand-tint text-brand"
                      : "border-line bg-white text-muted-foreground hover:bg-muted",
                  isPending && "cursor-not-allowed opacity-60",
                )}
              >
                <span className="mr-1.5 tabular-nums opacity-70">
                  {index + 1}
                </span>
                {quoteStatusLabel(step)}
              </button>
            </li>
          )
        })}
      </ol>

      <div className="flex flex-wrap gap-2">
        {prevStatus && (
          <button
            type="button"
            disabled={isPending}
            onClick={() => goTo(prevStatus)}
            className="min-h-11 rounded-lg border border-line bg-white px-3 text-sm font-medium transition-colors hover:bg-muted disabled:opacity-60"
          >
            Back to {quoteStatusLabel(prevStatus)}
          </button>
        )}
        {nextStatus && (
          <button
            type="button"
            disabled={isPending}
            onClick={() => goTo(nextStatus)}
            className="min-h-11 rounded-lg bg-brand px-4 text-sm font-semibold text-white transition-colors hover:bg-brand/90 disabled:opacity-60"
          >
            Mark as {quoteStatusLabel(nextStatus)}
          </button>
        )}
      </div>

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
