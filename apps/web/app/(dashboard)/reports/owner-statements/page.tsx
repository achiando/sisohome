'use client'

/**
 * /reports/owner-statements — monthly owner statements: per owner party,
 * rent & other collections, approved/paid expenses, the management fee
 * from the active agreement, and net remittance. Derived projection —
 * gated on statement.read; the API enforces scope server-side.
 */

import { useCallback, useEffect, useMemo, useState } from 'react'
import { ChevronRight, Download, Banknote } from 'lucide-react'

import { Badge } from '@workspace/ui/components/badge'
import { Button } from '@workspace/ui/components/button'
import { Card, CardContent } from '@workspace/ui/components/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@workspace/ui/components/dialog'
import { UniversalForm } from '@workspace/ui/components/form'
import { Input } from '@workspace/ui/components/input'
import { PageLoader } from '@workspace/ui/components/loader'
import { toast } from '@workspace/ui/components/toast'
import type { FormSection } from '@workspace/ui/types/components'
import { formatDate, formatMoney } from '@/app/(dashboard)/_components/domain/format'
import { PageHeader } from '@/app/(dashboard)/_components/domain/page-header'
import { ScopeDenied } from '@/app/(dashboard)/_components/domain/scope-denied'
import { useUiPermission } from '@/components/shell/use-ui-permission'
import { downloadCsv, type CsvColumn } from '@/lib/csv'

type CurrencyTotals = {
  rentCollected: number
  otherIncome: number
  expenses: number
  managementFee: number
  netRemittance: number
}

type StatementProperty = {
  propertyId: string
  propertyName: string
  propertyCode: string | null
  ownership: 'WHOLE' | 'UNITS'
  sharePercent: number | null
  unitsOwned: number
  byCurrency: Record<string, CurrencyTotals>
}

type OwnerStatement = {
  ownerPartyId: string
  ownerName: string
  partyType: string
  properties: StatementProperty[]
  propertyCount: number
  totals: Record<string, CurrencyTotals>
}

type StatementsResult = {
  month: string
  periodStart: string
  periodEnd: string
  owners: OwnerStatement[]
}

type RemittanceRow = {
  id: string
  ownerPartyId: string
  periodMonth: string
  amount: string
  currency: string
  method: string | null
  reference: string | null
  paidAt: string
  notes: string | null
  ownerParty: { id: string; name: string; partyType: string }
}

const METHOD_LABEL: Record<string, string> = {
  CASH: 'Cash',
  MPESA: 'M-Pesa',
  BANK_TRANSFER: 'Bank transfer',
  CARD: 'Card',
  CHEQUE: 'Cheque',
  OTHER: 'Other',
}

const PARTY_LABEL: Record<string, string> = {
  INDIVIDUAL: 'Individual',
  COMPANY: 'Company',
  TRUST: 'Trust',
  GOVERNMENT: 'Government',
  OTHER: 'Other',
}

function currentMonth(): string {
  const d = new Date()
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
}

function currenciesOf(totals: Record<string, CurrencyTotals>): string[] {
  return Object.keys(totals).sort()
}

function MoneyCell({ totals, pick }: { totals: Record<string, CurrencyTotals>; pick: (t: CurrencyTotals) => number }) {
  const currencies = currenciesOf(totals)
  if (currencies.length === 0) return <span className="text-muted-foreground">—</span>
  return (
    <span className="flex flex-col items-end">
      {currencies.map((cur) => {
        const t = totals[cur]
        if (!t) return null
        return (
          <span key={cur} className="tabular-nums">
            {formatMoney(pick(t), cur)}
          </span>
        )
      })}
    </span>
  )
}

const OWNER_CSV_COLUMNS: CsvColumn<{
  owner: string
  property: string
  ownership: string
  share: string
  currency: string
  rent: number
  other: number
  expenses: number
  fee: number
  net: number
}>[] = [
  { header: 'Owner', value: (r) => r.owner },
  { header: 'Property', value: (r) => r.property },
  { header: 'Ownership', value: (r) => r.ownership },
  { header: 'Share %', value: (r) => r.share },
  { header: 'Currency', value: (r) => r.currency },
  { header: 'Rent collected', value: (r) => r.rent },
  { header: 'Other income', value: (r) => r.other },
  { header: 'Expenses', value: (r) => r.expenses },
  { header: 'Management fee', value: (r) => r.fee },
  { header: 'Net remittance', value: (r) => r.net },
]

type Values = Record<string, unknown>

function RemittanceDialog(props: {
  open: boolean
  onClose: () => void
  onSaved: () => void
  owner: OwnerStatement
  month: string
  defaultCurrency: string
  defaultAmount: number
  /** Existing payout id for this owner+month+currency → PATCH instead of POST. */
  existingId?: string | null
}) {
  const { open, onClose, owner, month } = props
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{props.existingId ? 'Update remittance' : 'Record remittance'}</DialogTitle>
          <DialogDescription>
            Money paid to {owner.ownerName} for {month}. One remittance per currency per month.
          </DialogDescription>
        </DialogHeader>
        {open ? <RemittanceForm key={`${owner.ownerPartyId}:${month}:${props.defaultCurrency}:${props.existingId ?? 'new'}`} {...props} /> : null}
      </DialogContent>
    </Dialog>
  )
}

function RemittanceForm({
  onClose,
  onSaved,
  owner,
  month,
  defaultCurrency,
  defaultAmount,
  existingId,
}: {
  onClose: () => void
  onSaved: () => void
  owner: OwnerStatement
  month: string
  defaultCurrency: string
  defaultAmount: number
  existingId?: string | null
}) {
  const currencies = currenciesOf(owner.totals)
  const [values, setValues] = useState<Values>(() => ({
    currency: defaultCurrency,
    amount: defaultAmount ? String(defaultAmount) : '',
    method: 'BANK_TRANSFER',
    reference: '',
    paidAt: new Date().toISOString().slice(0, 10),
    notes: '',
  }))
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

  const sections: FormSection[] = useMemo(
    () => [
      {
        id: 'remittance',
        title: 'Remittance',
        columns: 2,
        fields: [
          {
            name: 'currency',
            label: 'Currency',
            type: 'select',
            required: true,
            colSpan: 1,
            options: currencies.map((c) => ({ value: c, label: c })),
          },
          {
            name: 'amount',
            label: 'Amount paid',
            type: 'number',
            required: true,
            colSpan: 1,
          },
          {
            name: 'method',
            label: 'Method',
            type: 'select',
            required: true,
            colSpan: 1,
            options: Object.entries(METHOD_LABEL).map(([value, label]) => ({ value, label })),
          },
          {
            name: 'reference',
            label: 'Reference (optional)',
            type: 'text',
            colSpan: 1,
          },
          {
            name: 'paidAt',
            label: 'Paid on',
            type: 'date',
            required: true,
            colSpan: 1,
          },
          {
            name: 'notes',
            label: 'Notes (optional)',
            type: 'text',
            colSpan: 1,
          },
        ],
      },
    ],
    [currencies],
  )

  const handleSubmit = async (v: Values) => {
    const errs: Record<string, string> = {}
    const amount = Number(v.amount)
    if (!Number.isFinite(amount) || amount <= 0) errs.amount = 'Enter a positive amount'
    if (!v.paidAt) errs.paidAt = 'Pick a date'
    setErrors(errs)
    if (Object.keys(errs).length > 0) return

    setSaving(true)
    try {
      const payload = {
        ...(existingId
          ? {}
          : { ownerPartyId: owner.ownerPartyId, periodMonth: month }),
        amount,
        currency: String(v.currency ?? 'KES').toUpperCase(),
        method: v.method,
        reference: String(v.reference ?? '').trim() || null,
        paidAt: v.paidAt,
        notes: String(v.notes ?? '').trim() || null,
      }
      const res = await fetch(existingId ? `/api/remittances/${existingId}` : '/api/remittances', {
        method: existingId ? 'PATCH' : 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast.error(data.error ?? 'Could not record remittance')
        setSaving(false)
        return
      }
      toast.success('Remittance recorded')
      onSaved()
      onClose()
    } catch {
      toast.error('Network error — nothing was saved')
      setSaving(false)
    }
  }

  return (
    <UniversalForm
      title="Record remittance"
      mode="create"
      variant="standard"
      sections={sections}
      values={values}
      errors={errors}
      onChange={(name, value) => {
        setErrors((prev) => {
          if (!prev[name]) return prev
          const next = { ...prev }
          delete next[name]
          return next
        })
        setValues((prev) => ({ ...prev, [name]: value }))
      }}
      onSubmit={handleSubmit}
      primaryLabel={saving ? 'Saving…' : 'Record remittance'}
      isLoading={saving}
      onCancel={onClose}
      bare
      formClassName="w-full"
    />
  )
}

export default function OwnerStatementsPage() {
  const [month, setMonth] = useState(currentMonth())
  const [data, setData] = useState<StatementsResult | null>(null)
  const [remittances, setRemittances] = useState<RemittanceRow[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [payoutFor, setPayoutFor] = useState<{ owner: OwnerStatement; currency: string } | null>(null)

  const { hasUiPermission } = useUiPermission()
  const allowed = hasUiPermission('statement.read')
  const canReadRemit = hasUiPermission('remittance.list') || hasUiPermission('remittance.read')
  const canCreateRemit = hasUiPermission('remittance.create')
  const canUpdateRemit = hasUiPermission('remittance.update')

  const load = useCallback(async (m: string) => {
    setLoading(true)
    try {
      const res = await fetch(`/api/statements/owners?month=${encodeURIComponent(m)}`, { credentials: 'include' })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const json = (await res.json()) as StatementsResult
      setData(json)
    } catch (e) {
      console.error('Owner statements fetch error:', e)
      setData(null)
    } finally {
      setLoading(false)
    }
    if (canReadRemit) {
      try {
        const res = await fetch(`/api/remittances?month=${encodeURIComponent(m)}`, { credentials: 'include' })
        if (res.ok) {
          const json = (await res.json()) as { remittances: RemittanceRow[] }
          setRemittances(json.remittances)
        }
      } catch (e) {
        console.error('Remittances fetch error:', e)
      }
    } else {
      setRemittances([])
    }
  }, [canReadRemit])

  useEffect(() => {
    if (allowed) void load(month)
  }, [allowed, month, load])

  const selected = useMemo(
    () => data?.owners.find((o) => o.ownerPartyId === selectedId) ?? null,
    [data, selectedId],
  )

  /** ownerPartyId → currency → { paid, rows } */
  const remitByOwner = useMemo(() => {
    const map = new Map<string, Map<string, { paid: number; rows: RemittanceRow[] }>>()
    for (const r of remittances) {
      let byCur = map.get(r.ownerPartyId)
      if (!byCur) {
        byCur = new Map()
        map.set(r.ownerPartyId, byCur)
      }
      const entry = byCur.get(r.currency) ?? { paid: 0, rows: [] }
      entry.paid += Number(r.amount)
      entry.rows.push(r)
      byCur.set(r.currency, entry)
    }
    return map
  }, [remittances])

  if (!allowed) return <ScopeDenied />

  const exportOwner = (owner: OwnerStatement) => {
    const rows = owner.properties.flatMap((p) =>
      currenciesOf(p.byCurrency).flatMap((cur) => {
        const t = p.byCurrency[cur]
        if (!t) return []
        return [{
          owner: owner.ownerName,
          property: p.propertyCode ? `${p.propertyName} (${p.propertyCode})` : p.propertyName,
          ownership: p.ownership === 'WHOLE' ? `Whole${p.sharePercent !== null ? ` · ${p.sharePercent}%` : ''}` : `${p.unitsOwned} unit(s)`,
          share: p.sharePercent !== null ? String(p.sharePercent) : '',
          currency: cur,
          rent: t.rentCollected,
          other: t.otherIncome,
          expenses: t.expenses,
          fee: t.managementFee,
          net: t.netRemittance,
        }]
      }),
    )
    downloadCsv(`owner-statement-${owner.ownerName}-${data?.month ?? month}`, OWNER_CSV_COLUMNS, rows)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Owner statements"
        description="Monthly collections, expenses, management fees and net remittance per owner."
        actions={
          <div className="w-40">
            <Input
              type="month"
              aria-label="Statement month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
            />
          </div>
        }
      />

      {loading ? (
        <PageLoader title="Loading statements" />
      ) : !data || data.owners.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border bg-card p-6 text-center text-sm text-muted-foreground shadow-xs">
          No ownership records with activity in {data?.month ?? month}. Statements appear once properties have
          owners and money movement in the period.
        </p>
      ) : (
        <>
          <Card variant="elevated">
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[880px] text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                      <th className="px-4 py-2 font-medium">Owner</th>
                      <th className="px-4 py-2 text-right font-medium">Properties</th>
                      <th className="px-4 py-2 text-right font-medium">Rent collected</th>
                      <th className="px-4 py-2 text-right font-medium">Other income</th>
                      <th className="px-4 py-2 text-right font-medium">Expenses</th>
                      <th className="px-4 py-2 text-right font-medium">Mgmt fee</th>
                      <th className="px-4 py-2 text-right font-medium">Net remittance</th>
                      <th className="px-4 py-2" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {data.owners.map((o) => (
                      <tr
                        key={o.ownerPartyId}
                        className="cursor-pointer hover:bg-muted/50"
                        onClick={() => setSelectedId(selectedId === o.ownerPartyId ? null : o.ownerPartyId)}
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <ChevronRight
                              className={`size-4 text-muted-foreground transition-transform ${selectedId === o.ownerPartyId ? 'rotate-90' : ''}`}
                              aria-hidden="true"
                            />
                            <div>
                              <p className="font-medium">{o.ownerName}</p>
                              <p className="text-xs text-muted-foreground">{PARTY_LABEL[o.partyType] ?? o.partyType}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums">{o.propertyCount}</td>
                        <td className="px-4 py-3 text-right"><MoneyCell totals={o.totals} pick={(t) => t.rentCollected} /></td>
                        <td className="px-4 py-3 text-right"><MoneyCell totals={o.totals} pick={(t) => t.otherIncome} /></td>
                        <td className="px-4 py-3 text-right"><MoneyCell totals={o.totals} pick={(t) => t.expenses} /></td>
                        <td className="px-4 py-3 text-right"><MoneyCell totals={o.totals} pick={(t) => t.managementFee} /></td>
                        <td className="px-4 py-3 text-right font-medium"><MoneyCell totals={o.totals} pick={(t) => t.netRemittance} /></td>
                        <td className="px-4 py-3 text-right">
                          <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); exportOwner(o) }}>
                            <Download className="size-4" aria-hidden="true" />
                            CSV
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {selected && (
            <Card variant="elevated">
              <CardContent className="space-y-4 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold">{selected.ownerName}</h2>
                    <p className="text-sm text-muted-foreground">
                      {data.month} · {selected.propertyCount} propert{selected.propertyCount === 1 ? 'y' : 'ies'}
                    </p>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => exportOwner(selected)}>
                    <Download className="size-4" aria-hidden="true" />
                    Export CSV
                  </Button>
                </div>
                <div className="overflow-x-auto rounded-xl border border-border">
                  <table className="w-full min-w-[860px] text-sm">
                    <thead>
                      <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                        <th className="px-4 py-2 font-medium">Property</th>
                        <th className="px-4 py-2 font-medium">Ownership</th>
                        <th className="px-4 py-2 text-right font-medium">Rent</th>
                        <th className="px-4 py-2 text-right font-medium">Other</th>
                        <th className="px-4 py-2 text-right font-medium">Expenses</th>
                        <th className="px-4 py-2 text-right font-medium">Mgmt fee</th>
                        <th className="px-4 py-2 text-right font-medium">Net</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {selected.properties.map((p) => (
                        <tr key={p.propertyId}>
                          <td className="px-4 py-3">
                            <p className="font-medium">{p.propertyName}</p>
                            {p.propertyCode && <p className="text-xs text-muted-foreground">{p.propertyCode}</p>}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <Badge variant="neutral" size="sm">
                                {p.ownership === 'WHOLE' ? 'Whole property' : `${p.unitsOwned} unit${p.unitsOwned === 1 ? '' : 's'}`}
                              </Badge>
                              {p.sharePercent !== null && (
                                <span className="text-xs text-muted-foreground">{p.sharePercent}%</span>
                              )}
                            </div>
                          </td>
                          {(['rentCollected', 'otherIncome', 'expenses', 'managementFee', 'netRemittance'] as const).map((key, i) => (
                            <td key={key} className={`px-4 py-3 text-right tabular-nums ${i === 4 ? 'font-medium' : ''}`}>
                              <MoneyCell totals={p.byCurrency} pick={(t) => t[key]} />
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {canReadRemit && (
                  <div className="space-y-3">
                    <h3 className="text-sm font-semibold">Remittances</h3>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {currenciesOf(selected.totals).map((cur) => {
                        const t = selected.totals[cur]
                        if (!t) return null
                        const remit = remitByOwner.get(selected.ownerPartyId)?.get(cur)
                        const paid = remit?.paid ?? 0
                        const outstanding = t.netRemittance - paid
                        return (
                          <div key={cur} className="rounded-xl border border-border p-3">
                            <div className="flex items-center justify-between">
                              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{cur}</p>
                              {((!remit && canCreateRemit && outstanding > 0) ||
                                (remit && canUpdateRemit)) && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => setPayoutFor({ owner: selected, currency: cur })}
                                >
                                  <Banknote className="size-4" aria-hidden="true" />
                                  {remit ? 'Update payout' : 'Record payout'}
                                </Button>
                              )}
                            </div>
                            <dl className="mt-2 space-y-1 text-sm">
                              <div className="flex justify-between">
                                <dt className="text-muted-foreground">Net due</dt>
                                <dd className="tabular-nums">{formatMoney(t.netRemittance, cur)}</dd>
                              </div>
                              <div className="flex justify-between">
                                <dt className="text-muted-foreground">Remitted</dt>
                                <dd className="tabular-nums">{formatMoney(paid, cur)}</dd>
                              </div>
                              <div className="flex justify-between font-medium">
                                <dt>Outstanding</dt>
                                <dd className={`tabular-nums ${outstanding > 0 ? 'text-amber-600' : outstanding < 0 ? 'text-destructive' : ''}`}>
                                  {formatMoney(outstanding, cur)}
                                </dd>
                              </div>
                            </dl>
                            {remit && remit.rows.length > 0 && (
                              <ul className="mt-2 space-y-1 border-t border-border pt-2 text-xs text-muted-foreground">
                                {remit.rows.map((r) => (
                                  <li key={r.id} className="flex justify-between gap-2">
                                    <span>
                                      {formatDate(r.paidAt)} · {METHOD_LABEL[r.method ?? ''] ?? r.method ?? '—'}
                                      {r.reference ? ` · ${r.reference}` : ''}
                                    </span>
                                    <span className="tabular-nums">{formatMoney(Number(r.amount), r.currency)}</span>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </>
      )}

      {payoutFor && (
        <RemittanceDialog
          open
          onClose={() => setPayoutFor(null)}
          onSaved={() => void load(month)}
          owner={payoutFor.owner}
          month={month}
          defaultCurrency={payoutFor.currency}
          defaultAmount={
            (() => {
              const t = payoutFor.owner.totals[payoutFor.currency]
              const remit = remitByOwner.get(payoutFor.owner.ownerPartyId)?.get(payoutFor.currency)
              if (remit?.rows[0]) return Number(remit.rows[0].amount)
              const paid = remit?.paid ?? 0
              return t ? Math.max(0, t.netRemittance - paid) : 0
            })()
          }
          existingId={
            remitByOwner.get(payoutFor.owner.ownerPartyId)?.get(payoutFor.currency)?.rows[0]?.id ?? null
          }
        />
      )}
    </div>
  )
}
