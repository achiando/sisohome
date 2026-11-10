/**
 * Property expenses (money-out) — submit → approve → pay.
 *
 * Lifecycle mirrors adjustments: SUBMITTED (`expense.create`) →
 * APPROVED/REJECTED (`expense.approve`, separation of duties) → PAID
 * (`expense.update` records that the money actually left). REJECTED/PAID
 * are terminal; there is no delete — history is the audit trail.
 *
 * Scoping: expenses are property children — reads go through
 * `propertyScopeWhere(actor)` on the parent; mutations key by the row's own
 * `organizationId` (the SUBMITTING org — a PM/MM org logging spend on a
 * client's property writes under its own org, matching the adjustment
 * pattern). MM orgs reach client properties via the agreement / assigned-
 * work-order arms, so they can log job costs against client assets.
 */

import { Prisma } from '@workspace/database';
import type { PropertyExpenseCategory, PropertyExpenseStatus } from '@workspace/database';
import { db } from '@/lib/auth';
import { RouteError } from '@/lib/api-route';
import { auditLog } from './audit';
import { createChargeWithInvoice } from './charge';
import { propertyScopeWhere, requirePropertyInScope, type ScopeActor } from './property-scope';

type Raw = Record<string, unknown>;

export const EXPENSE_CATEGORIES: PropertyExpenseCategory[] = [
  'REPAIRS',
  'CLEANING',
  'SECURITY',
  'UTILITIES',
  'MANAGEMENT_FEE',
  'MARKETING',
  'INSURANCE',
  'OTHER',
];

export const EXPENSE_PAYERS = ['OWNER', 'TENANT'] as const;

const EXPENSE_STATUSES: PropertyExpenseStatus[] = ['SUBMITTED', 'APPROVED', 'REJECTED', 'PAID'];

export interface ExpenseRow {
  id: string;
  propertyId: string;
  unitId: string | null;
  vendorName: string | null;
  category: string;
  amount: string;
  currency: string;
  incurredAt: string;
  description: string | null;
  status: string;
  payer: string;
  recoveryChargeId: string | null;
  paidAt: string | null;
  decidedAt: string | null;
  createdAt: string;
  property: { id: string; name: string };
  unit: { id: string; unitRef: string; label: string | null } | null;
  submittedBy: { id: string; displayName: string | null; email: string } | null;
  approvedBy: { id: string; displayName: string | null; email: string } | null;
}

const EXPENSE_INCLUDE = {
  property: { select: { id: true, name: true } },
  unit: { select: { id: true, unitRef: true, label: true } },
} satisfies Prisma.PropertyExpenseInclude;

type ExpenseRecord = Prisma.PropertyExpenseGetPayload<{ include: typeof EXPENSE_INCLUDE }>;

function str(v: unknown): string | undefined {
  if (typeof v !== 'string') return undefined;
  const t = v.trim();
  return t === '' ? undefined : t;
}

function dateRequired(v: unknown, field: string): Date {
  const d = v instanceof Date ? v : new Date(String(v ?? ''));
  if (Number.isNaN(d.getTime())) throw new RouteError(400, `${field} must be a valid date`);
  return d;
}

function dateOrNull(v: unknown, field: string): Date | null {
  if (v === null || v === '' || v === undefined) return null;
  return dateRequired(v, field);
}

function moneyRequired(v: unknown, field: string): Prisma.Decimal {
  const n = Number(v);
  if (!Number.isFinite(n) || n <= 0) throw new RouteError(400, `${field} must be a positive number`);
  return new Prisma.Decimal(n.toFixed(2));
}

async function peopleMap(ids: (string | null)[]): Promise<
  Map<string, { id: string; displayName: string | null; email: string }>
> {
  const unique = [...new Set(ids.filter((i): i is string => Boolean(i)))];
  if (unique.length === 0) return new Map();
  const users = await db.user.findMany({
    where: { id: { in: unique } },
    select: { id: true, displayName: true, email: true },
  });
  return new Map(users.map((u) => [u.id, u]));
}

function shape(row: ExpenseRecord, people: Map<string, { id: string; displayName: string | null; email: string }>): ExpenseRow {
  return {
    id: row.id,
    propertyId: row.propertyId,
    unitId: row.unitId,
    vendorName: row.vendorName,
    category: row.category,
    amount: row.amount.toString(),
    currency: row.currency,
    incurredAt: row.incurredAt.toISOString().slice(0, 10),
    description: row.description,
    status: row.status,
    payer: row.payer,
    recoveryChargeId: row.recoveryChargeId,
    paidAt: row.paidAt ? row.paidAt.toISOString() : null,
    decidedAt: row.decidedAt ? row.decidedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    property: row.property,
    unit: row.unit,
    submittedBy: row.submittedByUserId ? (people.get(row.submittedByUserId) ?? null) : null,
    approvedBy: row.approvedByUserId ? (people.get(row.approvedByUserId) ?? null) : null,
  };
}

async function shapeMany(rows: ExpenseRecord[]): Promise<ExpenseRow[]> {
  const people = await peopleMap(rows.flatMap((r) => [r.submittedByUserId, r.approvedByUserId]));
  return rows.map((r) => shape(r, people));
}

// ── reads ────────────────────────────────────────────────────────────────────

export interface ExpenseFilters {
  propertyId?: string;
  status?: string;
  category?: string;
  q?: string;
}

export async function listExpenses(actor: ScopeActor, filters: ExpenseFilters = {}): Promise<ExpenseRow[]> {
  const and: Prisma.PropertyExpenseWhereInput[] = [
    { property: propertyScopeWhere(actor) },
  ];
  if (filters.propertyId) {
    await requirePropertyInScope(actor, filters.propertyId);
    and.push({ propertyId: filters.propertyId });
  }
  if (filters.status) {
    const s = filters.status.toUpperCase();
    if (!EXPENSE_STATUSES.includes(s as PropertyExpenseStatus)) {
      throw new RouteError(400, `status must be one of ${EXPENSE_STATUSES.join(', ')}`);
    }
    and.push({ status: s as PropertyExpenseStatus });
  }
  if (filters.category) {
    const c = filters.category.toUpperCase();
    if (!EXPENSE_CATEGORIES.includes(c as PropertyExpenseCategory)) {
      throw new RouteError(400, `category must be one of ${EXPENSE_CATEGORIES.join(', ')}`);
    }
    and.push({ category: c as PropertyExpenseCategory });
  }
  const q = filters.q?.trim();
  if (q) {
    and.push({
      OR: [
        { vendorName: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
        { property: { name: { contains: q, mode: 'insensitive' } } },
      ],
    });
  }

  const rows = await db.propertyExpense.findMany({
    where: { AND: and },
    include: EXPENSE_INCLUDE,
    orderBy: { incurredAt: 'desc' },
    take: 300,
  });
  // SUBMITTED first (the approval queue), then most recent spend — enum
  // order isn't alphabetical-friendly so sort explicitly.
  const rank = (s: PropertyExpenseStatus) => (s === 'SUBMITTED' ? 0 : 1);
  rows.sort((a, b) => rank(a.status) - rank(b.status));
  return shapeMany(rows);
}

async function requireExpenseInScope(actor: ScopeActor, id: string) {
  const row = await db.propertyExpense.findFirst({
    where: { id, property: propertyScopeWhere(actor) },
    select: {
      id: true,
      organizationId: true,
      status: true,
      propertyId: true,
      unitId: true,
      payer: true,
      category: true,
      vendorName: true,
      description: true,
      amount: true,
      currency: true,
      incurredAt: true,
      recoveryChargeId: true,
      property: { select: { portfolioOrganizationId: true } },
    },
  });
  if (!row) throw new RouteError(404, 'Expense not found');
  return row;
}

// ── create ───────────────────────────────────────────────────────────────────

export async function createExpense(actor: ScopeActor, raw: unknown): Promise<ExpenseRow> {
  const body = (raw ?? {}) as Raw;
  const propertyId = str(body.propertyId);
  if (!propertyId) throw new RouteError(400, 'propertyId is required');
  await requirePropertyInScope(actor, propertyId);

  const category = (str(body.category)?.toUpperCase() ?? 'OTHER') as PropertyExpenseCategory;
  if (!EXPENSE_CATEGORIES.includes(category)) {
    throw new RouteError(400, `category must be one of ${EXPENSE_CATEGORIES.join(', ')}`);
  }
  const amount = moneyRequired(body.amount, 'amount');
  const currency = (str(body.currency)?.toUpperCase() ?? 'KES');
  if (currency.length !== 3) throw new RouteError(400, 'currency must be a 3-letter code');
  const incurredAt = dateRequired(body.incurredAt ?? new Date().toISOString().slice(0, 10), 'incurredAt');

  const unitId = str(body.unitId) ?? null;
  if (unitId) {
    const unit = await db.unit.findFirst({ where: { id: unitId, propertyId }, select: { id: true } });
    if (!unit) throw new RouteError(400, 'unitId does not belong to this property');
  }

  const payer = (str(body.payer)?.toUpperCase() ?? 'OWNER') as (typeof EXPENSE_PAYERS)[number];
  if (!EXPENSE_PAYERS.includes(payer)) {
    throw new RouteError(400, `payer must be one of ${EXPENSE_PAYERS.join(', ')}`);
  }
  if (payer === 'TENANT' && !unitId) {
    throw new RouteError(400, 'Tenant-paid expenses need a unit — the cost is recovered from that unit\'s lease');
  }

  const created = await db.propertyExpense.create({
    data: {
      organizationId: actor.organizationId,
      propertyId,
      unitId,
      vendorName: str(body.vendorName) ?? null,
      category,
      amount,
      currency,
      incurredAt,
      description: str(body.description) ?? null,
      payer,
      status: 'SUBMITTED',
      submittedByUserId: actor.userId,
    },
    include: EXPENSE_INCLUDE,
  });

  await auditLog(actor, 'PROPERTY_EXPENSE', 'expense.create', created.id, {
    propertyId,
    category,
    amount: amount.toString(),
  });
  return shape(created, await peopleMap([created.submittedByUserId]));
}

// ── update (SUBMITTED only) ──────────────────────────────────────────────────

const EDITABLE_FIELDS = ['vendorName', 'category', 'amount', 'currency', 'incurredAt', 'description', 'unitId', 'payer'] as const;

export async function updateExpense(actor: ScopeActor, id: string, raw: unknown): Promise<ExpenseRow> {
  const existing = await requireExpenseInScope(actor, id);
  if (existing.status !== 'SUBMITTED') {
    throw new RouteError(409, `A ${existing.status.toLowerCase()} expense cannot be edited`);
  }
  const body = (raw ?? {}) as Raw;

  // Unchecked input: unitId is a bare FK scalar excluded from the checked
  // relation-aware update type in this Prisma version.
  const data: Prisma.PropertyExpenseUncheckedUpdateManyInput = {};
  if ('vendorName' in body) data.vendorName = str(body.vendorName) ?? null;
  if ('description' in body) data.description = str(body.description) ?? null;
  if ('category' in body) {
    const c = str(body.category)?.toUpperCase() as PropertyExpenseCategory;
    if (!EXPENSE_CATEGORIES.includes(c)) throw new RouteError(400, `category must be one of ${EXPENSE_CATEGORIES.join(', ')}`);
    data.category = c;
  }
  if ('amount' in body) data.amount = moneyRequired(body.amount, 'amount');
  if ('currency' in body) {
    const cur = str(body.currency)?.toUpperCase();
    if (!cur || cur.length !== 3) throw new RouteError(400, 'currency must be a 3-letter code');
    data.currency = cur;
  }
  if ('incurredAt' in body) data.incurredAt = dateOrNull(body.incurredAt, 'incurredAt') ?? undefined;
  if ('unitId' in body) {
    const unitId = str(body.unitId) ?? null;
    if (unitId) {
      const unit = await db.unit.findFirst({ where: { id: unitId, propertyId: existing.propertyId }, select: { id: true } });
      if (!unit) throw new RouteError(400, 'unitId does not belong to this property');
    }
    data.unitId = unitId;
  }
  if ('payer' in body) {
    const payer = str(body.payer)?.toUpperCase();
    if (!payer || !EXPENSE_PAYERS.includes(payer as (typeof EXPENSE_PAYERS)[number])) {
      throw new RouteError(400, `payer must be one of ${EXPENSE_PAYERS.join(', ')}`);
    }
    data.payer = payer as never;
  }
  const effPayer = ('payer' in data ? data.payer : existing.payer) as string;
  const effUnitId = 'unitId' in data ? (data.unitId as string | null) : existing.unitId;
  if (effPayer === 'TENANT' && !effUnitId) {
    throw new RouteError(400, "Tenant-paid expenses need a unit — the cost is recovered from that unit's lease");
  }
  if (Object.keys(data).length === 0) throw new RouteError(400, 'No fields to update');

  const result = await db.propertyExpense.updateMany({
    where: { id: existing.id, organizationId: existing.organizationId, status: 'SUBMITTED' },
    data,
  });
  if (result.count === 0) throw new RouteError(409, 'Expense status changed — reload and retry');

  await auditLog(actor, 'PROPERTY_EXPENSE', 'expense.update', id, {
    fields: Object.keys(data).filter((f) => (EDITABLE_FIELDS as readonly string[]).includes(f)),
  });
  const row = await db.propertyExpense.findUniqueOrThrow({ where: { id }, include: EXPENSE_INCLUDE });
  return shape(row, await peopleMap([row.submittedByUserId, row.approvedByUserId]));
}

// ── lifecycle ────────────────────────────────────────────────────────────────

async function transition(
  actor: ScopeActor,
  id: string,
  from: PropertyExpenseStatus,
  to: PropertyExpenseStatus,
  extra: Prisma.PropertyExpenseUpdateManyMutationInput = {},
  action: string,
): Promise<ExpenseRow> {
  const existing = await requireExpenseInScope(actor, id);
  if (existing.status !== from) {
    throw new RouteError(409, `Expense is ${existing.status.toLowerCase()} — expected ${from.toLowerCase()}`);
  }
  const result = await db.propertyExpense.updateMany({
    where: { id: existing.id, organizationId: existing.organizationId, status: from },
    data: { status: to, ...extra },
  });
  if (result.count === 0) throw new RouteError(409, 'Expense status changed — reload and retry');
  await auditLog(actor, 'PROPERTY_EXPENSE', `expense.${action}`, id, { from, to });
  const row = await db.propertyExpense.findUniqueOrThrow({ where: { id }, include: EXPENSE_INCLUDE });
  return shape(row, await peopleMap([row.submittedByUserId, row.approvedByUserId]));
}

/**
 * TENANT-payer recovery: post a Charge to the unit's ACTIVE lease primary
 * tenant so the cost lands in the ledger (rent roll, portal statement,
 * dues). Runs AFTER the approval transition so a failed bill can never
 * leave a phantom charge behind — worst case the expense is approved but
 * unbilled, which the audit trail (`expense.recovery_failed`) exposes.
 */
async function billTenantForExpense(
  actor: ScopeActor,
  row: {
    id: string;
    propertyId: string;
    unitId: string | null;
    category: string;
    vendorName: string | null;
    description: string | null;
    amount: unknown;
    currency: string;
    incurredAt: Date;
    property: { portfolioOrganizationId: string };
  },
): Promise<string | null> {
  if (!row.unitId) return null;
  const lease = await db.lease.findFirst({
    where: {
      status: 'ACTIVE',
      propertyId: row.propertyId,
      units: { some: { unitId: row.unitId } },
    },
    select: {
      id: true,
      parties: {
        where: { relationship: 'PRIMARY' },
        take: 1,
        select: { tenantId: true },
      },
    },
  });
  const tenantId = lease?.parties[0]?.tenantId;
  if (!lease || !tenantId) return null;

  const chargeId = await createChargeWithInvoice({
    organizationId: row.property.portfolioOrganizationId,
    propertyId: row.propertyId,
    unitId: row.unitId,
    leaseId: lease.id,
    tenantId,
    chargeType: 'OTHER',
    title: `Expense recovery — ${row.vendorName ?? row.description ?? row.category.toLowerCase()}`,
    amount: row.amount as Prisma.Decimal,
    currency: row.currency,
    dueDate: row.incurredAt,
    postedAt: new Date(),
    notes: `Recoverable expense ${row.id} (approved)`,
  });
  return chargeId;
}

/** SUBMITTED → APPROVED / REJECTED (separation of duties: expense.approve). */
export async function decideExpense(actor: ScopeActor, id: string, decision: 'APPROVED' | 'REJECTED') {
  const approved = await transition(
    actor,
    id,
    'SUBMITTED',
    decision,
    { approvedByUserId: actor.userId, decidedAt: new Date() },
    decision === 'APPROVED' ? 'approve' : 'reject',
  );

  // Tenant-paid recovery — only on APPROVED, only once (recoveryChargeId
  // guard), and never allowed to fail the decision itself.
  if (decision === 'APPROVED' && approved.payer === 'TENANT' && approved.unitId && !approved.recoveryChargeId) {
    const row = await db.propertyExpense.findUniqueOrThrow({
      where: { id },
      select: {
        id: true,
        propertyId: true,
        unitId: true,
        category: true,
        vendorName: true,
        description: true,
        amount: true,
        currency: true,
        incurredAt: true,
        property: { select: { portfolioOrganizationId: true } },
      },
    });
    try {
      const chargeId = await billTenantForExpense(actor, row);
      if (chargeId) {
        await db.propertyExpense.updateMany({
          where: { id, status: 'APPROVED', recoveryChargeId: null },
          data: { recoveryChargeId: chargeId },
        });
        await auditLog(actor, 'PROPERTY_EXPENSE', 'expense.recovery_billed', id, { chargeId });
      } else {
        await auditLog(actor, 'PROPERTY_EXPENSE', 'expense.recovery_skipped', id, {
          reason: 'no active lease with a primary tenant on this unit',
        });
      }
    } catch (err) {
      await auditLog(actor, 'PROPERTY_EXPENSE', 'expense.recovery_failed', id, {
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }
  return approved;
}

/** APPROVED → PAID — records that the money actually left (expense.update). */
export async function payExpense(actor: ScopeActor, id: string) {
  return transition(actor, id, 'APPROVED', 'PAID', { paidAt: new Date() }, 'pay');
}
