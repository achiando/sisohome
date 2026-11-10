'use client'

/**
 * ExpenseDialog — submit a property expense (money-out). Property → unit
 * cascade like ChargeDialog; lands as SUBMITTED for expense.approve.
 */

import { useEffect, useMemo, useState } from 'react'
import { toast } from '@workspace/ui/components/toast'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@workspace/ui/components/dialog'
import { UniversalForm } from '@workspace/ui/components/form'
import type { FormSection } from '@workspace/ui/types/components'
import { usePropertyOptions } from './doc-dialogs'

type Values = Record<string, unknown>

const NONE = '__none__'

const CATEGORY_OPTIONS = [
  { value: 'REPAIRS', label: 'Repairs' },
  { value: 'CLEANING', label: 'Cleaning' },
  { value: 'SECURITY', label: 'Security' },
  { value: 'UTILITIES', label: 'Utilities' },
  { value: 'MANAGEMENT_FEE', label: 'Management fee' },
  { value: 'MARKETING', label: 'Marketing' },
  { value: 'INSURANCE', label: 'Insurance' },
  { value: 'OTHER', label: 'Other' },
]

type UnitOption = { id: string; label: string }

export function ExpenseDialog({
  open,
  onClose,
  onCreated,
  context,
}: {
  open: boolean
  onClose: () => void
  onCreated?: () => void
  /** Pre-fill targeting (e.g. created from a property Costs tab). */
  context?: { propertyId?: string; unitId?: string | null } | null
}) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>New expense</DialogTitle>
          <DialogDescription>
            Money spent on the property — repairs, utilities, contractor bills. Submitted for approval
            before it counts as spent.
          </DialogDescription>
        </DialogHeader>
        {open ? <ExpenseInner onClose={onClose} onCreated={onCreated} context={context ?? null} /> : null}
      </DialogContent>
    </Dialog>
  )
}

function ExpenseInner({
  onClose,
  onCreated,
  context,
}: {
  onClose: () => void
  onCreated?: () => void
  context: { propertyId?: string; unitId?: string | null } | null
}) {
  const propertyOptions = usePropertyOptions()
  const locked = Boolean(context?.propertyId)
  const lockedPropertyId = context?.propertyId ?? ''
  const [units, setUnits] = useState<UnitOption[]>([])
  const [values, setValues] = useState<Values>(() => ({
    propertyId: context?.propertyId ?? '',
    unitId: context?.unitId ?? NONE,
    category: 'REPAIRS',
    vendorName: '',
    amount: '',
    currency: 'KES',
    incurredAt: new Date().toISOString().slice(0, 10),
    description: '',
    payer: 'OWNER',
  }))
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

  const propertyId = typeof values.propertyId === 'string' ? values.propertyId : ''
  useEffect(() => {
    if (!propertyId) return
    let cancelled = false
    fetch(`/api/units?propertyId=${encodeURIComponent(propertyId)}`, { credentials: 'include' })
      .then(async (res) => (res.ok ? res.json() : { units: [] }))
      .then((data: { units?: { id: string; unitRef: string; label: string | null }[] }) => {
        if (!cancelled) {
          setUnits(
            (data.units ?? []).map((u) => ({
              id: u.id,
              label: u.label ?? u.unitRef,
            })),
          )
        }
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [propertyId])

  const sections: FormSection[] = useMemo(
    () => [
      {
        id: 'expense',
        title: 'Expense',
        columns: 2,
        fields: [
          {
            name: 'propertyId',
            label: 'Property',
            type: 'select',
            required: true,
            colSpan: 1,
            options: locked ? propertyOptions.filter((o) => o.value === lockedPropertyId) : propertyOptions,
            placeholder: locked ? undefined : 'Select a property',
            disabled: locked,
          },
          {
            name: 'unitId',
            label: 'Unit',
            type: 'select',
            colSpan: 1,
            disabled: locked,
            options: [
              { value: NONE, label: 'Whole property' },
              ...units.map((u) => ({ value: u.id, label: u.label })),
            ],
          },
          {
            name: 'payer',
            label: 'Paid by',
            type: 'select',
            required: true,
            colSpan: 1,
            options: [
              { value: 'OWNER', label: 'Owner / company' },
              { value: 'TENANT', label: 'Tenant (billed back)' },
            ],
            helperText: 'Tenant-paid costs post a charge to the unit\u2019s lease on approval.',
          },
          {
            name: 'category',
            label: 'Category',
            type: 'select',
            required: true,
            colSpan: 1,
            options: CATEGORY_OPTIONS,
          },
          {
            name: 'vendorName',
            label: 'Vendor / payee (optional)',
            type: 'text',
            colSpan: 1,
          },
          {
            name: 'amount',
            label: 'Amount',
            type: 'number',
            required: true,
            colSpan: 1,
          },
          {
            name: 'currency',
            label: 'Currency',
            type: 'text',
            required: true,
            colSpan: 1,
          },
          {
            name: 'incurredAt',
            label: 'Date incurred',
            type: 'date',
            required: true,
            colSpan: 1,
          },
          {
            name: 'description',
            label: 'Description (optional)',
            type: 'text',
            colSpan: 1,
          },
        ],
      },
    ],
    [propertyOptions, units, locked, lockedPropertyId],
  )

  const handleSubmit = async (v: Values) => {
    const errs: Record<string, string> = {}
    if (!v.propertyId) errs.propertyId = 'Pick a property'
    const amount = Number(v.amount)
    if (!Number.isFinite(amount) || amount <= 0) errs.amount = 'Enter a positive amount'
    if (!v.incurredAt) errs.incurredAt = 'Pick a date'
    if (v.payer === 'TENANT' && (!v.unitId || v.unitId === NONE)) {
      errs.unitId = 'Pick the unit whose tenant is billed'
    }
    setErrors(errs)
    if (Object.keys(errs).length > 0) return

    setSaving(true)
    try {
      const res = await fetch('/api/expenses', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          propertyId: v.propertyId,
          unitId: v.unitId !== NONE ? v.unitId : null,
          category: v.category,
          vendorName: String(v.vendorName ?? '').trim() || null,
          amount,
          currency: String(v.currency ?? 'KES').trim().toUpperCase(),
          incurredAt: v.incurredAt,
          description: String(v.description ?? '').trim() || null,
          payer: v.payer === 'TENANT' ? 'TENANT' : 'OWNER',
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast.error(data.error ?? 'Could not create expense')
        setSaving(false)
        return
      }
      toast.success('Expense submitted for approval')
      onCreated?.()
      onClose()
    } catch {
      toast.error('Network error — nothing was saved')
      setSaving(false)
    }
  }

  return (
    <UniversalForm
      title="New expense"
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
        setValues((prev) => {
          const next = { ...prev, [name]: value }
          if (name === 'propertyId') {
            next.unitId = NONE
            setUnits([])
          }
          return next
        })
      }}
      onSubmit={handleSubmit}
      primaryLabel={saving ? 'Submitting…' : 'Submit expense'}
      isLoading={saving}
      onCancel={onClose}
      bare
      formClassName="w-full"
    />
  )
}
