'use client'

/**
 * PropertyReportTab — the property-manager monthly report (Slice 3b).
 * Month-by-month billed vs paid for rent + utilities over a rolling window,
 * plus a "Generate month" action (POST /api/charges/generate) that creates
 * one month's rent from active leases + utility bills from unit schedules.
 * Idempotent server-side — regenerating a month is a no-op for existing rows.
 *
 * UI pass (no schema/API change): months sorted newest-first, collection-rate
 * summary, outstanding (billed − collected) columns, totals footer, CSV
 * export of the same authorized rows, and an empty state.
 */

import { useCallback, useEffect, useMemo, useState } from 'react'
import { CalendarPlus, Download } from 'lucide-react'
import { toast } from '@workspace/ui/components/toast'

import { Badge } from '@workspace/ui/components/badge'
import { Button } from '@workspace/ui/components/button'
import { Card, CardContent } from '@workspace/ui/components/card'
import { PageLoader } from '@workspace/ui/components/loader'
import { useUiPermission } from '@/components/shell/use-ui-permission'
import { downloadCsv } from '@/lib/csv'
import { formatMoney } from '@/app/(dashboard)/_components/domain/format'

type MonthRow = {
  month: string
  rent: { billed: string; paid: string; status: string }
  utilities: { billed: string; paid: string; status: string }
}

const STATUS_VARIANT: Record<string, 'success' | 'warning' | 'info' | 'neutral'> = {
  PAID: 'success',
  PARTIAL: 'warning',
  PENDING: 'info',
  NONE: 'neutral',
}

const STATUS_LABEL: Record<string, string> = {
  PAID: 'Paid',
  PARTIAL: 'Partial',
  PENDING: 'Pending',
  NONE: 'No charges',
}

function monthLabel(m: string) {
  const [y, mo] = m.split('-')
  const names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  return `${names[Number(mo) - 1] ?? mo} ${y}`
}

function monthsAgo(n: number): string {
  const d = new Date()
  d.setMonth(d.getMonth() - n)
  return d.toISOString().slice(0, 7)
}

function thisMonth(): string {
  return new Date().toISOString().slice(0, 7)
}

function outstanding(billed: string, paid: string): number {
  return Math.max(0, Number(billed) - Number(paid))
}

function StatusBadge({ status }: { status: string }) {
  return (
    <Badge variant={STATUS_VARIANT[status] ?? 'neutral'} size="sm" shape="pill">
      {STATUS_LABEL[status] ?? status}
    </Badge>
  )
}

export function PropertyReportTab({
  propertyId,
  currency,
}: {
  propertyId: string
  currency: string | null
}) {
  const { hasUiPermission } = useUiPermission()
  const canRead = hasUiPermission('charge.list')
  const canCreate = hasUiPermission('charge.create')
  const [rows, setRows] = useState<MonthRow[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [generating, setGenerating] = useState(false)

  const load = useCallback(() => {
    if (!canRead) return
    let cancelled = false
    fetch(
      `/api/ledger/monthly?propertyId=${encodeURIComponent(propertyId)}&from=${monthsAgo(11)}&to=${monthsAgo(0)}`,
      { credentials: 'include' },
    )
      .then(async (res) => {
        const data = await res.json().catch(() => ({}))
        if (!res.ok) throw new Error(data.error ?? 'Failed to load report')
        return data as { months: MonthRow[] }
      })
      .then((data) => {
        if (!cancelled) setRows(data.months ?? [])
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load report')
      })
    return () => {
      cancelled = true
    }
  }, [propertyId, canRead])

  useEffect(() => {
    const cleanup = load()
    return cleanup
  }, [load])

  const generateMonth = useCallback(async () => {
    setGenerating(true)
    try {
      const res = await fetch('/api/charges/generate', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ propertyId, month: thisMonth() }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast.error(data.error ?? 'Could not generate charges')
        return
      }
      const r = data.result ?? {}
      toast.success(
        `Generated ${r.month ?? thisMonth()}: ${r.rentCreated ?? 0} rent, ${r.utilitiesCreated ?? 0} utility charges`,
      )
      load()
    } catch {
      toast.error('Network error — nothing was generated')
    } finally {
      setGenerating(false)
    }
  }, [propertyId, load])

  const sorted = useMemo(
    () => [...(rows ?? [])].sort((a, b) => b.month.localeCompare(a.month)),
    [rows],
  )

  const cur = currency ?? 'KES'
  const totals = sorted.reduce(
    (acc, m) => ({
      rentBilled: acc.rentBilled + Number(m.rent.billed),
      rentPaid: acc.rentPaid + Number(m.rent.paid),
      utilBilled: acc.utilBilled + Number(m.utilities.billed),
      utilPaid: acc.utilPaid + Number(m.utilities.paid),
    }),
    { rentBilled: 0, rentPaid: 0, utilBilled: 0, utilPaid: 0 },
  )
  const billedAll = totals.rentBilled + totals.utilBilled
  const paidAll = totals.rentPaid + totals.utilPaid
  const collectionRate = billedAll > 0 ? Math.round((paidAll / billedAll) * 100) : null

  const exportCsv = useCallback(() => {
    downloadCsv(
      `property-report-${propertyId.slice(0, 8)}`,
      [
        { header: 'Month', value: (m: MonthRow) => monthLabel(m.month) },
        { header: 'Rent billed', value: (m) => m.rent.billed },
        { header: 'Rent collected', value: (m) => m.rent.paid },
        { header: 'Rent outstanding', value: (m) => outstanding(m.rent.billed, m.rent.paid).toFixed(2) },
        { header: 'Rent status', value: (m) => m.rent.status },
        { header: 'Utilities billed', value: (m) => m.utilities.billed },
        { header: 'Utilities collected', value: (m) => m.utilities.paid },
        { header: 'Utilities outstanding', value: (m) => outstanding(m.utilities.billed, m.utilities.paid).toFixed(2) },
        { header: 'Utilities status', value: (m) => m.utilities.status },
      ],
      sorted,
    )
    toast.success('Report exported as CSV')
  }, [sorted, propertyId])

  if (!canRead) {
    return (
      <p className="rounded-2xl border border-dashed border-border bg-card p-6 text-center text-sm text-muted-foreground shadow-xs">
        You need the charge.list permission to view the monthly report.
      </p>
    )
  }
  if (error) {
    return (
      <p className="rounded-2xl border border-dashed border-border bg-card p-6 text-center text-sm text-destructive shadow-xs">
        {error}
      </p>
    )
  }
  if (rows === null) return <PageLoader title="Loading report…" description="" />

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Billed vs collected, last {sorted.length} months (cash basis)
          {collectionRate !== null ? ` · ${collectionRate}% collected overall` : ''}
        </p>
        <div className="flex items-center gap-2">
          {sorted.length > 0 ? (
            <Button variant="outline" size="sm" onClick={exportCsv}>
              <Download className="size-4" aria-hidden="true" />
              Export CSV
            </Button>
          ) : null}
          {canCreate ? (
            <Button size="sm" disabled={generating} onClick={generateMonth}>
              <CalendarPlus className="size-4" aria-hidden="true" />
              {generating ? 'Generating…' : 'Generate this month'}
            </Button>
          ) : null}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {[
          { label: 'Rent billed', value: totals.rentBilled },
          { label: 'Rent collected', value: totals.rentPaid },
          { label: 'Utilities billed', value: totals.utilBilled },
          { label: 'Utilities collected', value: totals.utilPaid },
          {
            label: 'Total outstanding',
            value: billedAll - paidAll,
            tone: billedAll - paidAll > 0 ? 'text-amber-700 dark:text-amber-300' : undefined,
          },
        ].map((t) => (
          <Card key={t.label} variant="outlined" size="sm">
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">{t.label}</p>
              <p className={`text-lg font-semibold tabular-nums ${t.tone ?? ''}`}>{formatMoney(t.value, cur)}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {sorted.length === 0 ? (
        <Card variant="outlined" size="sm">
          <CardContent className="p-8 text-center">
            <p className="text-sm font-medium">No billing activity yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {canCreate
                ? 'Generate this month to post rent and utility charges, then the report fills in.'
                : 'Charges appear here once billing runs for this property.'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-xs">
          <table className="w-full min-w-[860px] text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-4 py-2 font-medium">Month</th>
                <th className="px-4 py-2 text-right font-medium">Rent billed</th>
                <th className="px-4 py-2 text-right font-medium">Rent collected</th>
                <th className="px-4 py-2 text-right font-medium">Rent due</th>
                <th className="px-4 py-2 font-medium">Rent status</th>
                <th className="px-4 py-2 text-right font-medium">Utilities billed</th>
                <th className="px-4 py-2 text-right font-medium">Utilities collected</th>
                <th className="px-4 py-2 text-right font-medium">Utilities due</th>
                <th className="px-4 py-2 font-medium">Utilities status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {sorted.map((m) => {
                const rentDue = outstanding(m.rent.billed, m.rent.paid)
                const utilDue = outstanding(m.utilities.billed, m.utilities.paid)
                return (
                  <tr key={m.month} className="hover:bg-muted/40">
                    <td className="px-4 py-2 font-medium">{monthLabel(m.month)}</td>
                    <td className="px-4 py-2 text-right tabular-nums">{formatMoney(m.rent.billed, cur)}</td>
                    <td className="px-4 py-2 text-right tabular-nums">{formatMoney(m.rent.paid, cur)}</td>
                    <td className={`px-4 py-2 text-right tabular-nums ${rentDue > 0 ? 'font-medium text-amber-700 dark:text-amber-300' : 'text-muted-foreground'}`}>
                      {formatMoney(rentDue, cur)}
                    </td>
                    <td className="px-4 py-2"><StatusBadge status={m.rent.status} /></td>
                    <td className="px-4 py-2 text-right tabular-nums">{formatMoney(m.utilities.billed, cur)}</td>
                    <td className="px-4 py-2 text-right tabular-nums">{formatMoney(m.utilities.paid, cur)}</td>
                    <td className={`px-4 py-2 text-right tabular-nums ${utilDue > 0 ? 'font-medium text-amber-700 dark:text-amber-300' : 'text-muted-foreground'}`}>
                      {formatMoney(utilDue, cur)}
                    </td>
                    <td className="px-4 py-2"><StatusBadge status={m.utilities.status} /></td>
                  </tr>
                )
              })}
            </tbody>
            <tfoot>
              <tr className="border-t border-border font-medium">
                <td className="px-4 py-2">Total ({sorted.length} months)</td>
                <td className="px-4 py-2 text-right tabular-nums">{formatMoney(totals.rentBilled, cur)}</td>
                <td className="px-4 py-2 text-right tabular-nums">{formatMoney(totals.rentPaid, cur)}</td>
                <td className="px-4 py-2 text-right tabular-nums">{formatMoney(totals.rentBilled - totals.rentPaid, cur)}</td>
                <td className="px-4 py-2" />
                <td className="px-4 py-2 text-right tabular-nums">{formatMoney(totals.utilBilled, cur)}</td>
                <td className="px-4 py-2 text-right tabular-nums">{formatMoney(totals.utilPaid, cur)}</td>
                <td className="px-4 py-2 text-right tabular-nums">{formatMoney(totals.utilBilled - totals.utilPaid, cur)}</td>
                <td className="px-4 py-2" />
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  )
}
