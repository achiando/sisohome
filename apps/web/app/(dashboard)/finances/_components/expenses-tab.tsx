'use client'

/**
 * Expenses tab — money-out register: SUBMITTED first (approval queue with
 * Approve/Reject for expense.approve), APPROVED rows get a "Mark paid"
 * action (expense.update), PAID/REJECTED are terminal. "New expense"
 * (expense.create). CSV export of the same authorized rows.
 */

import { useCallback, useEffect, useState } from 'react'
import { Plus, Wallet } from 'lucide-react'

import { Badge } from '@workspace/ui/components/badge'
import { Button } from '@workspace/ui/components/button'
import { PageLoader } from '@workspace/ui/components/loader'
import { ResponsiveDataListing } from '@workspace/ui/components/shared'
import { toast } from '@workspace/ui/components/toast'
import { formatDate, formatMoney } from '@/app/(dashboard)/_components/domain/format'
import { useUiPermission } from '@/components/shell/use-ui-permission'
import type { CsvColumn } from '@/lib/csv'
import { ExpenseDialog } from './expense-dialog'
import { usePropertyOptions } from './doc-dialogs'
import { ExportCsvButton } from './export-csv-button'

type ExpenseRow = {
  id: string
  propertyId: string
  unitId: string | null
  vendorName: string | null
  category: string
  amount: string
  currency: string
  incurredAt: string
  description: string | null
  status: string
  payer: string
  recoveryChargeId: string | null
  paidAt: string | null
  decidedAt: string | null
  createdAt: string
  property: { id: string; name: string }
  unit: { id: string; unitRef: string; label: string | null } | null
  submittedBy: { id: string; displayName: string | null; email: string } | null
  approvedBy: { id: string; displayName: string | null; email: string } | null
}

const STATUS_TONE: Record<string, 'warning' | 'success' | 'error' | 'info'> = {
  SUBMITTED: 'warning',
  APPROVED: 'info',
  PAID: 'success',
  REJECTED: 'error',
}

const CATEGORY_LABEL: Record<string, string> = {
  REPAIRS: 'Repairs',
  CLEANING: 'Cleaning',
  SECURITY: 'Security',
  UTILITIES: 'Utilities',
  MANAGEMENT_FEE: 'Management fee',
  MARKETING: 'Marketing',
  INSURANCE: 'Insurance',
  OTHER: 'Other',
}

const CSV_COLUMNS: CsvColumn<ExpenseRow>[] = [
  { header: 'Property', value: (e) => e.property.name },
  { header: 'Unit', value: (e) => e.unit?.label ?? e.unit?.unitRef },
  { header: 'Category', value: (e) => CATEGORY_LABEL[e.category] ?? e.category },
  { header: 'Vendor', value: (e) => e.vendorName },
  { header: 'Description', value: (e) => e.description },
  { header: 'Currency', value: (e) => e.currency },
  { header: 'Amount', value: (e) => e.amount },
  { header: 'Incurred', value: (e) => e.incurredAt },
  { header: 'Status', value: (e) => e.status },
  { header: 'Paid by', value: (e) => (e.payer === 'TENANT' ? 'Tenant' : 'Owner') },
  { header: 'Submitted by', value: (e) => e.submittedBy?.displayName ?? e.submittedBy?.email },
  { header: 'Approved by', value: (e) => e.approvedBy?.displayName ?? e.approvedBy?.email },
  { header: 'Paid at', value: (e) => e.paidAt ? e.paidAt.slice(0, 10) : '' },
]

const STATUS_FILTERS = [
  { value: '', label: 'All statuses' },
  { value: 'SUBMITTED', label: 'Submitted' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'PAID', label: 'Paid' },
  { value: 'REJECTED', label: 'Rejected' },
]

export function ExpensesTab() {
  const { hasUiPermission } = useUiPermission()
  const propertyOptions = usePropertyOptions()
  const [rows, setRows] = useState<ExpenseRow[] | null>(null)
  const [propertyId, setPropertyId] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)

  const load = useCallback(() => {
    let cancelled = false
    const params = new URLSearchParams()
    if (propertyId) params.set('propertyId', propertyId)
    if (statusFilter) params.set('status', statusFilter)
    const qs = params.toString()
    fetch(`/api/expenses${qs ? `?${qs}` : ''}`, { credentials: 'include' })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}))
        if (!res.ok) throw new Error(data.error ?? 'Failed to load expenses')
        return data as { expenses: ExpenseRow[] }
      })
      .then((data) => {
        if (!cancelled) setRows(data.expenses ?? [])
      })
      .catch((err: unknown) => {
        if (!cancelled) toast.error(err instanceof Error ? err.message : 'Failed to load expenses')
      })
    return () => {
      cancelled = true
    }
  }, [propertyId, statusFilter])

  useEffect(() => {
    const cleanup = load()
    return cleanup
  }, [load])

  const act = useCallback(
    async (id: string, action: 'approve' | 'reject' | 'pay') => {
      try {
        const res = await fetch(`/api/expenses/${id}/${action}`, {
          method: 'POST',
          credentials: 'include',
        })
        const data = await res.json().catch(() => ({}))
        if (!res.ok) {
          toast.error(data.error ?? 'Could not update expense')
          return
        }
        toast.success(
          action === 'approve' ? 'Expense approved' : action === 'reject' ? 'Expense rejected' : 'Expense marked paid',
        )
        load()
      } catch {
        toast.error('Network error — nothing changed')
      }
    },
    [load],
  )

  if (rows === null) return <PageLoader title="Loading expenses…" description="" />

  const canApprove = hasUiPermission('expense.approve')
  const canPay = hasUiPermission('expense.update')

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <ExportCsvButton filename="expenses" columns={CSV_COLUMNS} rows={rows} />
      </div>

      <ResponsiveDataListing<ExpenseRow>
        title="Expenses"
        hideHeaderOnMobile
        items={rows}
        loading={false}
        skeletonCount={5}
        count={rows.length}
        rowKey={(e) => e.id}
        columns={[
          {
            header: 'Expense',
            cell: (e) => (
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">
                  {e.vendorName ?? e.description ?? CATEGORY_LABEL[e.category] ?? e.category}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {e.property.name}
                  {e.unit ? ` · ${e.unit.label ?? e.unit.unitRef}` : ''}
                </p>
              </div>
            ),
          },
          {
            header: 'Category',
            cell: (e) => (
              <div className="flex flex-wrap items-center gap-1">
                <Badge variant="neutral" size="sm">{CATEGORY_LABEL[e.category] ?? e.category}</Badge>
                {e.payer === 'TENANT' ? (
                  <Badge variant="info" size="sm">tenant-billed</Badge>
                ) : null}
              </div>
            ),
          },
          {
            header: 'Amount',
            cell: (e) => (
              <span className="text-sm font-medium tabular-nums">{formatMoney(e.amount, e.currency)}</span>
            ),
          },
          {
            header: 'Incurred',
            cell: (e) => <span className="text-sm text-muted-foreground">{formatDate(e.incurredAt)}</span>,
          },
          {
            header: 'Status',
            cell: (e) => (
              <Badge variant={STATUS_TONE[e.status] ?? 'neutral'} size="sm">
                {e.status}
              </Badge>
            ),
          },
          {
            header: 'Submitted',
            cell: (e) => (
              <div className="min-w-0">
                <p className="truncate text-sm">{e.submittedBy?.displayName ?? e.submittedBy?.email ?? '—'}</p>
                <p className="text-xs text-muted-foreground">{formatDate(e.createdAt)}</p>
              </div>
            ),
          },
          {
            header: '',
            className: 'w-40',
            cell: (e) => {
              if (e.status === 'SUBMITTED' && canApprove) {
                return (
                  <div className="flex justify-end gap-1">
                    <Button size="sm" variant="outline" onClick={() => act(e.id, 'approve')}>
                      Approve
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => act(e.id, 'reject')}>
                      Reject
                    </Button>
                  </div>
                )
              }
              if (e.status === 'APPROVED' && canPay) {
                return (
                  <div className="flex justify-end">
                    <Button size="sm" variant="outline" onClick={() => act(e.id, 'pay')}>
                      Mark paid
                    </Button>
                  </div>
                )
              }
              return null
            },
          },
        ]}
        cardMapper={{
          id: (e) => e.id,
          title: (e) => e.vendorName ?? e.description ?? CATEGORY_LABEL[e.category] ?? e.category,
          subtitle: (e) => `${CATEGORY_LABEL[e.category] ?? e.category} · ${e.property.name}`,
          statusBadge: (e) => (
            <Badge variant={STATUS_TONE[e.status] ?? 'neutral'} size="sm">
              {e.status}
            </Badge>
          ),
          amount: (e) => <span className="font-semibold tabular-nums">{formatMoney(e.amount, e.currency)}</span>,
          detailFields: (e) => [
            { label: 'Incurred', value: formatDate(e.incurredAt) },
            { label: 'Submitted', value: formatDate(e.createdAt) },
            ...(e.paidAt ? [{ label: 'Paid', value: formatDate(e.paidAt) }] : []),
          ],
          actions: (e) => {
            if (e.status === 'SUBMITTED' && canApprove) {
              return [
                { label: 'Approve', variant: 'outline' as const, onClick: () => act(e.id, 'approve') },
                { label: 'Reject', variant: 'outline' as const, onClick: () => act(e.id, 'reject') },
              ]
            }
            if (e.status === 'APPROVED' && canPay) {
              return [{ label: 'Mark paid', variant: 'outline' as const, onClick: () => act(e.id, 'pay') }]
            }
            return []
          },
        }}
        filters={[
          {
            key: 'property',
            label: 'Property',
            value: propertyId,
            onChange: setPropertyId,
            options: [{ value: '', label: 'All properties' }, ...propertyOptions],
          },
          {
            key: 'status',
            label: 'Status',
            value: statusFilter,
            onChange: setStatusFilter,
            options: STATUS_FILTERS,
          },
        ]}
        filterChips
        emptyState={{
          icon: Wallet,
          title: 'No expenses',
          description: 'Repairs, utilities and other property costs show up here for approval.',
        }}
        primaryAction={
          hasUiPermission('expense.create')
            ? { label: 'New expense', icon: Plus, onClick: () => setDialogOpen(true) }
            : undefined
        }
      />

      <ExpenseDialog open={dialogOpen} onClose={() => setDialogOpen(false)} onCreated={load} />
    </div>
  )
}
