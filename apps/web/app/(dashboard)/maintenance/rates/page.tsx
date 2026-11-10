'use client'

/**
 * /maintenance/rates — the org's service rate card: what it charges
 * clients (per job, per month, per unit/month, per sqft/month). This is
 * the "how much we charge" register for maintenance companies, waste
 * collectors and cleaning firms — and for landlords/PMs tracking what
 * they pay contractors.
 */

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Plus, Tags } from 'lucide-react'

import {
  ResponsiveDataListing,
  type CardMapper,
  type ColumnDef,
} from '@workspace/ui/components/shared'
import { Badge } from '@workspace/ui/components/badge'
import { Button } from '@workspace/ui/components/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@workspace/ui/components/dialog'
import { UniversalForm } from '@workspace/ui/components/form'
import { toast } from '@workspace/ui/components/toast'
import type { FormSection } from '@workspace/ui/types/components'
import { formatMoney } from '@/app/(dashboard)/_components/domain/format'
import { PageHeader } from '@/app/(dashboard)/_components/domain/page-header'
import { ScopeDenied } from '@/app/(dashboard)/_components/domain/scope-denied'
import { useUiPermission } from '@/components/shell/use-ui-permission'
import { usePropertyOptions } from '@/app/(dashboard)/finances/_components/doc-dialogs'

type RateRow = {
  id: string
  name: string
  description: string | null
  unitPrice: string
  currency: string
  billingUnit: string
  propertyId: string | null
  active: boolean
  createdAt: string
}

type Values = Record<string, unknown>

const BILLING_LABEL: Record<string, string> = {
  PER_JOB: 'per job',
  PER_MONTH: 'per month',
  PER_UNIT_MONTH: 'per unit / month',
  PER_SQFT_MONTH: 'per m² / month',
}

const BILLING_OPTIONS = Object.entries(BILLING_LABEL).map(([value, label]) => ({ value, label }))

function RateDialog({ open, onClose, onSaved }: { open: boolean; onClose: () => void; onSaved: () => void }) {
  const propertyOptions = usePropertyOptions()
  const [values, setValues] = useState<Values>({
    name: '',
    propertyId: '',
    unitPrice: '',
    currency: 'KES',
    billingUnit: 'PER_JOB',
    description: '',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

  const sections: FormSection[] = [
    {
      id: 'rate',
      title: 'Rate',
      columns: 2,
      fields: [
        { name: 'name', label: 'Service name', type: 'text', required: true, colSpan: 2, placeholder: 'e.g. Waste collection — weekly' },
        {
          name: 'propertyId',
          label: 'Client property (optional)',
          type: 'select',
          colSpan: 2,
          options: [{ value: '', label: 'All clients / general rate' }, ...propertyOptions],
          helperText: 'Leave blank for a general rate; pick a property for a client-specific price.',
        },
        { name: 'unitPrice', label: 'Price', type: 'number', required: true, colSpan: 1 },
        { name: 'currency', label: 'Currency', type: 'text', required: true, colSpan: 1 },
        { name: 'billingUnit', label: 'Billed', type: 'select', required: true, colSpan: 2, options: BILLING_OPTIONS },
        { name: 'description', label: 'Notes (optional)', type: 'text', colSpan: 2 },
      ],
    },
  ]

  const submit = async (v: Values) => {
    const errs: Record<string, string> = {}
    if (!String(v.name ?? '').trim()) errs.name = 'Name is required'
    const price = Number(v.unitPrice)
    if (!Number.isFinite(price) || price <= 0) errs.unitPrice = 'Enter a positive price'
    setErrors(errs)
    if (Object.keys(errs).length > 0) return
    setSaving(true)
    try {
      const res = await fetch('/api/service-rates', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: String(v.name).trim(),
          propertyId: v.propertyId ? String(v.propertyId) : null,
          unitPrice: price,
          currency: String(v.currency ?? 'KES').trim().toUpperCase(),
          billingUnit: v.billingUnit,
          description: String(v.description ?? '').trim() || null,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast.error(data.error ?? 'Could not save rate')
        setSaving(false)
        return
      }
      toast.success('Rate added')
      onSaved()
      onClose()
    } catch {
      toast.error('Network error — nothing was saved')
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>New rate</DialogTitle>
          <DialogDescription>
            What you charge for a service — used on quotes, work orders and client billing.
          </DialogDescription>
        </DialogHeader>
        {open ? (
          <UniversalForm
            title="New rate"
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
            onSubmit={submit}
            primaryLabel={saving ? 'Saving…' : 'Add rate'}
            isLoading={saving}
            onCancel={onClose}
            bare
            formClassName="w-full"
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

export default function RatesPage() {
  const { hasUiPermission } = useUiPermission()
  const [rows, setRows] = useState<RateRow[] | null>(null)
  const [search, setSearch] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)

  const load = useCallback(() => {
    let cancelled = false
    fetch('/api/service-rates', { credentials: 'include' })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}))
        if (!res.ok) throw new Error(data.error ?? 'Failed to load rates')
        return (data.rates ?? []) as RateRow[]
      })
      .then((list) => {
        if (!cancelled) setRows(list)
      })
      .catch((err: unknown) => {
        if (!cancelled) toast.error(err instanceof Error ? err.message : 'Failed to load rates')
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => load(), [load])

  const deactivate = async (id: string) => {
    try {
      const res = await fetch(`/api/service-rates/${id}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: false }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error ?? 'Failed to deactivate')
      toast.success('Rate deactivated')
      load()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to deactivate')
    }
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q || !rows) return rows ?? []
    return rows.filter((r) => r.name.toLowerCase().includes(q) || r.description?.toLowerCase().includes(q))
  }, [rows, search])

  if (!hasUiPermission('service_rate.list')) {
    return <ScopeDenied message="You need the service_rate.list permission to view the rate card." />
  }

  const columns: ColumnDef<RateRow>[] = [
    {
      header: 'Service',
      cell: (r) => (
        <div className="min-w-0">
          <p className="truncate font-medium">{r.name}</p>
          {r.description ? <p className="truncate text-xs text-muted-foreground">{r.description}</p> : null}
        </div>
      ),
    },
    {
      header: 'Price',
      cell: (r) => <span className="text-sm font-medium tabular-nums">{formatMoney(r.unitPrice, r.currency)}</span>,
    },
    {
      header: 'Billed',
      cell: (r) => <Badge variant="neutral" size="sm">{BILLING_LABEL[r.billingUnit] ?? r.billingUnit}</Badge>,
    },
    {
      header: 'Scope',
      cell: (r) => <span className="text-sm text-muted-foreground">{r.propertyId ? 'Client property' : 'General'}</span>,
    },
    {
      header: 'Status',
      cell: (r) => (
        <Badge variant="neutral" size="sm" className={r.active ? '' : 'bg-muted text-muted-foreground'}>
          {r.active ? 'active' : 'inactive'}
        </Badge>
      ),
    },
    {
      header: '',
      className: 'w-28',
      cell: (r) =>
        r.active && hasUiPermission('service_rate.update') ? (
          <div className="flex justify-end">
            <Button variant="ghost" size="sm" onClick={() => deactivate(r.id)}>
              Deactivate
            </Button>
          </div>
        ) : null,
    },
  ]

  const cardMapper: CardMapper<RateRow> = {
    id: (r) => r.id,
    title: (r) => r.name,
    subtitle: (r) => `${BILLING_LABEL[r.billingUnit] ?? r.billingUnit} · ${r.propertyId ? 'client property' : 'general'}`,
    statusBadge: (r) => (
      <Badge variant="neutral" size="sm" className={r.active ? '' : 'bg-muted text-muted-foreground'}>
        {r.active ? 'active' : 'inactive'}
      </Badge>
    ),
    amount: (r) => <span className="font-semibold tabular-nums">{formatMoney(r.unitPrice, r.currency)}</span>,
    detailFields: (r) => [{ label: 'Billed', value: BILLING_LABEL[r.billingUnit] ?? r.billingUnit }],
    actions: (r) =>
      r.active && hasUiPermission('service_rate.update')
        ? [{ label: 'Deactivate', variant: 'outline', onClick: () => deactivate(r.id) }]
        : [],
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Rate card"
        description={`${rows?.filter((r) => r.active).length ?? 0} active rates — what you charge clients for services.`}
        actions={
          hasUiPermission('service_rate.create') ? (
            <Button variant="primary" onClick={() => setDialogOpen(true)}>
              <Plus className="mr-1 h-4 w-4" /> New rate
            </Button>
          ) : undefined
        }
      />

      <ResponsiveDataListing<RateRow>
        title="Services & prices"
        hideHeaderOnMobile
        items={filtered}
        columns={columns}
        cardMapper={cardMapper}
        loading={rows === null}
        skeletonCount={5}
        count={rows?.length ?? 0}
        searchQuery={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search service"
        rowKey={(r) => r.id}
        emptyState={{
          icon: Tags,
          title: 'No rates yet',
          description: 'Add what you charge — waste collection, repairs, cleaning — per job or per month.',
        }}
        primaryAction={
          hasUiPermission('service_rate.create')
            ? { label: 'New rate', icon: Plus, onClick: () => setDialogOpen(true) }
            : undefined
        }
      />

      <RateDialog open={dialogOpen} onClose={() => setDialogOpen(false)} onSaved={load} />
    </div>
  )
}
