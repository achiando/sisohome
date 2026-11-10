'use client'

/**
 * /leasing/leases/[leaseId] — lease detail (plan-slice-2 §3).
 * Tabs: Overview (term + billing + lifecycle), Units, Parties, Documents,
 * Terms. Lifecycle actions render from LEASE_TRANSITIONS; party PII rides
 * the tenant.read gate on the API.
 */

import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Building2, Home, User, Banknote, CalendarDays, CalendarClock, PiggyBank, RefreshCw, PenLine, TriangleAlert } from 'lucide-react'

import { Badge } from '@workspace/ui/components/badge'
import { Button } from '@workspace/ui/components/button'
import { Card, CardContent } from '@workspace/ui/components/card'
import { PageLoader } from '@workspace/ui/components/loader'
import { toast } from '@workspace/ui/components/toast'
import { DetailTabs, type DetailTab } from '@/app/(dashboard)/_components/domain/detail-tabs'
import { PageHeader } from '@/app/(dashboard)/_components/domain/page-header'
import { ScopeDenied } from '@/app/(dashboard)/_components/domain/scope-denied'
import { formatDate, formatMoney, formatRelativeDay } from '@/app/(dashboard)/_components/domain/format'
import { SignedContractCard } from '@/app/(dashboard)/_components/domain/signed-contract-card'
import { useUiPermission } from '@/components/shell/use-ui-permission'
import { EntityDocumentsTab } from '../../_components/entity-documents-tab'
import { LeaseLifecycleActions } from '../../_components/lease-lifecycle-actions'
import { LeaseStatusBadge } from '../../_components/lease-status'
import { LeaseChargesTab } from '../../_components/lease-charges-tab'

type LeaseDetail = {
  id: string
  leaseRef: string | null
  status: string
  tenureType: string
  startsAt: string
  endsAt: string | null
  noticeDate: string | null
  signedAt: string | null
  currency: string
  billingFrequency: string
  paymentDueDay: number | null
  depositMonths: string | null
  noticeDays: number | null
  autoRenew: boolean
  terms: string | null
  property: { id: string; name: string; code?: string | null }
  units: {
    id: string
    monthlyRent: string
    currency: string | null
    billingFrequency: string | null
    depositAmount: string | null
    notes: string | null
    unit: { id: string; unitRef: string; label: string | null; status: string }
  }[]
  parties: {
    id: string
    relationship: string
    shareOfRent: string | null
    notes: string | null
    tenant: {
      id: string
      displayName: string
      email?: string | null
      phone?: string | null
      status: string
    }
  }[]
  renewals: { id: string; status: string; startsAt: string; endsAt: string | null }[]
  renewalOf: { id: string; status: string; startsAt: string; endsAt: string | null } | null
}

export default function LeaseDetailPage() {
  const router = useRouter()
  const params = useParams<{ leaseId: string }>()
  const leaseId = params.leaseId
  const { hasUiPermission } = useUiPermission()

  const [lease, setLease] = useState<LeaseDetail | null>(null)
  const [loading, setLoading] = useState(true)
  // Fixed once per mount so the expiry countdown doesn't shift on re-render.
  const [now] = useState(() => Date.now())

  const load = useCallback(() => {
    let cancelled = false
    fetch(`/api/leases/${leaseId}`, { credentials: 'include' })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}))
        if (!res.ok) throw new Error(data.error ?? 'Lease not found')
        return data.lease as LeaseDetail
      })
      .then((l) => {
        if (!cancelled) setLease(l)
      })
      .catch((err: unknown) => {
        if (!cancelled) toast.error(err instanceof Error ? err.message : 'Lease not found')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [leaseId])

  useEffect(() => load(), [load])

  if (!hasUiPermission('lease.read')) {
    return <ScopeDenied message="You need the lease.read permission to view leases. Ask an owner or admin of your organization." />
  }

  if (loading) return <PageLoader title="Loading lease…" />
  if (!lease) {
    return (
      <ScopeDenied
        message="This lease doesn't exist for your organization."
        backHref="/leasing/leases"
        backLabel="Back to leases"
      />
    )
  }

  const infoRow = (icon: ReactNode, label: string, value: string | number | null | undefined) =>
    value !== null && value !== undefined && value !== '' ? (
      <div className="flex items-center gap-3 text-sm">
        <span className="flex size-9 items-center justify-center rounded-xl bg-muted">{icon}</span>
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">{label}</p>
          <p className="truncate font-medium">{String(value)}</p>
        </div>
      </div>
    ) : null

  // ── derived money + expiry summary (pure UI projection of the lease row) ──
  const rentByCurrency = new Map<string, number>()
  const depositByCurrency = new Map<string, number>()
  const depositMonths = lease.depositMonths !== null ? Number(lease.depositMonths) : null
  for (const u of lease.units) {
    const cur = u.currency ?? lease.currency
    const rent = Number(u.monthlyRent)
    rentByCurrency.set(cur, (rentByCurrency.get(cur) ?? 0) + (Number.isFinite(rent) ? rent : 0))
    const dep =
      u.depositAmount !== null
        ? Number(u.depositAmount)
        : depositMonths !== null && Number.isFinite(rent)
          ? rent * depositMonths
          : null
    if (dep !== null && Number.isFinite(dep)) {
      depositByCurrency.set(cur, (depositByCurrency.get(cur) ?? 0) + dep)
    }
  }
  const daysToEnd = lease.endsAt
    ? Math.ceil((new Date(lease.endsAt).getTime() - now) / 86_400_000)
    : null
  const showExpiryWarning =
    daysToEnd !== null &&
    !Number.isNaN(daysToEnd) &&
    (lease.status === 'ACTIVE' || lease.status === 'ENDING' || lease.status === 'SCHEDULED') &&
    daysToEnd <= 60

  const summaryCard = (label: string, entries: [string, number][], fallback: string, suffix = '/mo') => (
    <Card variant="outlined" size="sm">
      <CardContent className="p-4">
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Banknote className="size-3.5" aria-hidden="true" /> {label}
        </p>
        {entries.length === 0 ? (
          <p className="mt-1 text-sm text-muted-foreground">{fallback}</p>
        ) : (
          entries.map(([cur, amount]) => (
            <p key={cur} className="mt-1 text-lg font-semibold tabular-nums">
              {formatMoney(amount, cur)}
              {suffix ? <span className="ml-1 text-xs font-normal text-muted-foreground">{suffix}</span> : null}
            </p>
          ))
        )}
      </CardContent>
    </Card>
  )

  const overview: DetailTab = {
    id: 'overview',
    label: 'Overview',
    content: (
      <div className="space-y-6">
        <SignedContractCard entityType="LEASE" entityId={lease.id} />
        <div className="grid gap-4 sm:grid-cols-2">
          {infoRow(<Building2 size={18} />, 'Property', lease.property.name)}
          {infoRow(<Home size={18} />, 'Units', lease.units.map((u) => u.unit.label ?? u.unit.unitRef).join(', '))}
          {infoRow(<User size={18} />, 'Primary tenant', (lease.parties.find((p) => p.relationship === 'PRIMARY') ?? lease.parties[0])?.tenant.displayName)}
          {infoRow(<Home size={18} />, 'Tenure', lease.tenureType === 'LICENSE' ? 'Licence' : 'Lease')}
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {infoRow(<CalendarDays size={18} />, 'Start', formatDate(lease.startsAt))}
          {infoRow(<CalendarDays size={18} />, 'End', lease.endsAt ? formatDate(lease.endsAt) : 'Month-to-month')}
          {infoRow(<Banknote size={18} />, 'Billing', `${lease.billingFrequency.toLowerCase()} · ${lease.currency}`)}
          {infoRow(<CalendarClock size={18} />, 'Payment due day', lease.paymentDueDay)}
          {infoRow(<PiggyBank size={18} />, 'Deposit (months)', lease.depositMonths)}
          {infoRow(<CalendarDays size={18} />, 'Notice (days)', lease.noticeDays)}
          {infoRow(<RefreshCw size={18} />, 'Auto-renew', lease.autoRenew ? 'Yes' : 'No')}
          {infoRow(<PenLine size={18} />, 'Signed', lease.signedAt ? formatDate(lease.signedAt) : null)}
        </div>
        {lease.renewalOf || lease.renewals.length > 0 ? (
          <div className="rounded-xl border border-border bg-card p-4 text-sm">
            {lease.renewalOf ? (
              <p>
                Renewal of{' '}
                <button
                  className="font-medium text-primary underline-offset-2 hover:underline"
                  onClick={() => router.push(`/leasing/leases/${lease.renewalOf!.id}`)}
                >
                  {lease.renewalOf.id.slice(0, 8)}
                </button>{' '}
                ({formatDate(lease.renewalOf.startsAt)} → {lease.renewalOf.endsAt ? formatDate(lease.renewalOf.endsAt) : 'open'})
              </p>
            ) : null}
            {lease.renewals.length > 0 ? (
              <p className={lease.renewalOf ? 'mt-2' : ''}>
                Renewed by {lease.renewals.length} lease(s){' '}
                {lease.renewals.map((r) => (
                  <button
                    key={r.id}
                    className="ml-1 font-medium text-primary underline-offset-2 hover:underline"
                    onClick={() => router.push(`/leasing/leases/${r.id}`)}
                  >
                    {r.id.slice(0, 8)}
                  </button>
                ))}
              </p>
            ) : null}
          </div>
        ) : null}
      </div>
    ),
  }

  const unitsTab: DetailTab = {
    id: 'units',
    label: `Units (${lease.units.length})`,
    content: (
      <div className="space-y-3">
        {lease.units.length === 0 ? (
          <p className="text-sm text-muted-foreground">No units on this lease.</p>
        ) : (
          lease.units.map((u) => (
            <div key={u.id} className="flex items-center justify-between rounded-xl border border-border bg-card p-4">
              <div className="min-w-0">
                <p className="font-medium">{u.unit.label ?? u.unit.unitRef}</p>
                <p className="text-xs text-muted-foreground">
                  {u.billingFrequency ? `${u.billingFrequency.toLowerCase()} override · ` : ''}
                  {u.currency ?? lease.currency}
                  {u.notes ? ` · ${u.notes}` : ''}
                </p>
              </div>
              <div className="text-right">
                <p className="font-medium">{u.monthlyRent}</p>
                {u.depositAmount ? <p className="text-xs text-muted-foreground">deposit {u.depositAmount}</p> : null}
              </div>
            </div>
          ))
        )}
      </div>
    ),
  }

  const partiesTab: DetailTab = {
    id: 'parties',
    label: `Parties (${lease.parties.length})`,
    content: (
      <div className="space-y-3">
        {lease.parties.map((p) => (
          <div key={p.id} className="flex items-center justify-between rounded-xl border border-border bg-card p-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="font-medium">{p.tenant.displayName}</p>
                <Badge variant="neutral" size="sm">{p.relationship}</Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                {p.tenant.email ?? p.tenant.phone ?? 'Contact not available'}
                {p.notes ? ` · ${p.notes}` : ''}
              </p>
            </div>
            {p.shareOfRent ? <p className="text-sm font-medium">{p.shareOfRent}</p> : null}
          </div>
        ))}
      </div>
    ),
  }

  const documentsTab: DetailTab = {
    id: 'documents',
    label: 'Documents',
    content: (
      <EntityDocumentsTab
        entityType="LEASE"
        entityId={lease.id}
        kindOptions={[
          { value: 'TENANCY_AGREEMENT', label: 'Tenancy agreement' },
          { value: 'CONTRACT', label: 'Contract' },
          { value: 'DEPOSIT_RECEIPT', label: 'Deposit receipt' },
          { value: 'INSURANCE', label: 'Insurance' },
          { value: 'NOTICE', label: 'Notice' },
          { value: 'OTHER', label: 'Other' },
        ]}
        storageHint={`leases/${lease.id.slice(0, 8)}`}
      />
    ),
  }

  const termsTab: DetailTab = {
    id: 'terms',
    label: 'Terms',
    content: (
      <div className="rounded-xl border border-border bg-card p-4">
        {lease.terms ? (
          <p className="whitespace-pre-wrap text-sm">{lease.terms}</p>
        ) : (
          <p className="text-sm text-muted-foreground">No general terms recorded.</p>
        )}
      </div>
    ),
  }

  const chargesTab: DetailTab | null = hasUiPermission('charge.list')
    ? {
        id: 'charges',
        label: 'Charges',
        content: (
          <LeaseChargesTab
            leaseId={lease.id}
            propertyId={lease.property.id}
            unitId={lease.units[0]?.unit.id ?? null}
            tenantId={(lease.parties.find((p) => p.relationship === 'PRIMARY') ?? lease.parties[0])?.tenant.id ?? null}
            currency={lease.currency}
          />
        ),
      }
    : null

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Button variant="text" size="sm" onClick={() => router.push('/leasing/leases')}>
          ← Leases
        </Button>
      </div>
      <PageHeader
        title={lease.leaseRef ?? `Lease ${lease.id.slice(0, 8)}`}
        description={`${lease.property.name} · ${formatDate(lease.startsAt)} → ${lease.endsAt ? formatDate(lease.endsAt) : 'open'}`}
        actions={
          <>
            <LeaseStatusBadge status={lease.status} />
            {hasUiPermission('lease.update') ? (
              <Button variant="outline" onClick={() => router.push(`/leasing/leases/${lease.id}/edit`)}>
                Edit
              </Button>
            ) : null}
            {hasUiPermission('lease.approve') ? (
              <LeaseLifecycleActions
                lease={{ id: lease.id, status: lease.status, startsAt: lease.startsAt, endsAt: lease.endsAt }}
                onChanged={load}
              />
            ) : null}
          </>
        }
      />

      {showExpiryWarning ? (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>
            {daysToEnd! < 0
              ? `This lease ended ${formatRelativeDay(lease.endsAt)} — move-out or renewal may be due.`
              : `This lease ${daysToEnd === 0 ? 'ends today' : `ends ${formatRelativeDay(lease.endsAt)}`} — start the renewal or move-out process.`}
          </p>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {summaryCard(
          'Monthly rent',
          [...rentByCurrency.entries()],
          'No unit rent recorded',
        )}
        {summaryCard(
          'Deposit',
          [...depositByCurrency.entries()],
          'No deposit recorded',
          '',
        )}
        <Card variant="outlined" size="sm">
          <CardContent className="p-4">
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <CalendarDays className="size-3.5" aria-hidden="true" /> Term
            </p>
            <p className="mt-1 text-lg font-semibold tabular-nums">
              {lease.endsAt ? formatRelativeDay(lease.endsAt) : 'Month-to-month'}
            </p>
            <p className="text-xs text-muted-foreground">
              {formatDate(lease.startsAt)} → {lease.endsAt ? formatDate(lease.endsAt) : 'open'}
            </p>
          </CardContent>
        </Card>
      </div>

      <DetailTabs
        tabs={[
          overview,
          unitsTab,
          partiesTab,
          ...(chargesTab ? [chargesTab] : []),
          documentsTab,
          termsTab,
        ]}
      />
    </div>
  )
}
