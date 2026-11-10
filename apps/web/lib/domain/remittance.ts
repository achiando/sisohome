/**
 * Owner remittances — records of money actually paid out to an owner party
 * against a statement period (`periodMonth` "YYYY-MM"). One row per
 * owner+month+currency; corrections go through update, never delete.
 *
 * Visibility is DERIVED, not stored: a payout is readable by any actor who
 * can scope at least one property the owner party has an ownership row on
 * (whole-property or strata unit level, any time window). The recording
 * org (`organizationId`) is the actor's org — a PM records remittances it
 * sends on behalf of owners, a landlord records its own.
 */

import { Prisma } from '@workspace/database';
import type { PaymentMethod } from '@workspace/database';
import { db } from '@/lib/auth';
import { RouteError } from '@/lib/api-route';
import { auditLog } from './audit';
import { propertyScopeWhere, type ScopeActor } from './property-scope';

type Raw = Record<string, unknown>;

const MONTH_RE = /^(\d{4})-(\d{2})$/;
const METHODS: PaymentMethod[] = ['CASH', 'MPESA', 'BANK_TRANSFER', 'CARD', 'CHEQUE', 'OTHER'];

const PAYOUT_INCLUDE = {
  ownerParty: { select: { id: true, name: true, partyType: true } },
} as const;

function str(v: unknown): string | undefined {
  if (typeof v !== 'string') return undefined;
  const t = v.trim();
  return t === '' ? undefined : t;
}

function parseMonth(v: unknown): string {
  const m = str(v);
  if (!m || !MONTH_RE.test(m)) throw new RouteError(400, 'periodMonth must be YYYY-MM');
  return m;
}

function money(v: unknown, field: string): Prisma.Decimal {
  const n = Number(v);
  if (!Number.isFinite(n) || n <= 0) throw new RouteError(400, `${field} must be a positive number`);
  return new Prisma.Decimal(n.toFixed(2));
}

/** Property ids the actor can scope — the remittance visibility boundary. */
async function scopedPropertyIds(actor: ScopeActor): Promise<string[]> {
  const rows = await db.property.findMany({
    where: propertyScopeWhere(actor),
    select: { id: true },
  });
  return rows.map((p) => p.id);
}

/** Ownership filter: owner has any ownership row touching a scoped property. */
function ownerVisibleWhere(propertyIds: string[]) {
  return {
    ownerships: {
      some: {
        OR: [
          { propertyId: { in: propertyIds } },
          { unit: { is: { propertyId: { in: propertyIds } } } },
        ],
      },
    },
  };
}

async function assertOwnerVisible(actor: ScopeActor, ownerPartyId: string) {
  const propertyIds = await scopedPropertyIds(actor);
  if (propertyIds.length === 0) throw new RouteError(404, 'Owner party not found');
  const party = await db.propertyOwnerParty.findFirst({
    where: { id: ownerPartyId, ...ownerVisibleWhere(propertyIds) },
    select: { id: true },
  });
  if (!party) throw new RouteError(404, 'Owner party not found');
}

export async function listRemittances(actor: ScopeActor, opts: { month?: string } = {}) {
  const month = opts.month ? parseMonth(opts.month) : undefined;
  const propertyIds = await scopedPropertyIds(actor);
  if (propertyIds.length === 0) return [];
  return db.ownerPayout.findMany({
    where: {
      ...(month ? { periodMonth: month } : {}),
      ownerParty: ownerVisibleWhere(propertyIds),
    },
    include: PAYOUT_INCLUDE,
    orderBy: [{ periodMonth: 'desc' }, { paidAt: 'desc' }],
  });
}

export async function createRemittance(actor: ScopeActor, raw: unknown) {
  const body = (raw ?? {}) as Raw;
  const ownerPartyId = str(body.ownerPartyId);
  if (!ownerPartyId) throw new RouteError(400, 'ownerPartyId is required');
  const periodMonth = parseMonth(body.periodMonth);
  const amount = money(body.amount, 'amount');
  const currency = (str(body.currency)?.toUpperCase() ?? 'KES');
  if (currency.length !== 3) throw new RouteError(400, 'currency must be a 3-letter code');

  let method: PaymentMethod | null = null;
  const rawMethod = str(body.method)?.toUpperCase();
  if (rawMethod) {
    if (!METHODS.includes(rawMethod as PaymentMethod)) {
      throw new RouteError(400, `method must be one of ${METHODS.join(', ')}`);
    }
    method = rawMethod as PaymentMethod;
  }

  const paidAtRaw = str(body.paidAt);
  const paidAt = paidAtRaw ? new Date(paidAtRaw) : new Date();
  if (Number.isNaN(paidAt.getTime())) throw new RouteError(400, 'paidAt must be a valid date');

  await assertOwnerVisible(actor, ownerPartyId);

  const existing = await db.ownerPayout.findUnique({
    where: { ownerPartyId_periodMonth_currency: { ownerPartyId, periodMonth, currency } },
    select: { id: true },
  });
  if (existing) {
    throw new RouteError(409, 'A remittance is already recorded for this owner, month and currency');
  }

  const created = await db.ownerPayout.create({
    data: {
      organizationId: actor.organizationId,
      ownerPartyId,
      periodMonth,
      amount,
      currency,
      method,
      reference: str(body.reference) ?? null,
      paidAt,
      notes: str(body.notes) ?? null,
      paidByUserId: actor.userId,
    },
    include: PAYOUT_INCLUDE,
  });

  await auditLog(actor, 'OWNER_PAYOUT', 'remittance.create', created.id, {
    ownerPartyId,
    periodMonth,
    amount: amount.toString(),
    currency,
  });
  return created;
}

const EDITABLE = ['amount', 'currency', 'method', 'reference', 'paidAt', 'notes'] as const;

export async function updateRemittance(actor: ScopeActor, id: string, raw: unknown) {
  const body = (raw ?? {}) as Raw;
  // Corrections are limited to the recording org — other scoped orgs can
  // read the payout (derived visibility) but not rewrite it.
  const existing = await db.ownerPayout.findFirst({
    where: { id, organizationId: actor.organizationId },
    select: { id: true },
  });
  if (!existing) throw new RouteError(404, 'Remittance not found');

  const data: Prisma.OwnerPayoutUpdateManyMutationInput = {};
  if ('amount' in body) data.amount = money(body.amount, 'amount');
  if ('currency' in body) {
    const currency = (str(body.currency)?.toUpperCase() ?? 'KES');
    if (currency.length !== 3) throw new RouteError(400, 'currency must be a 3-letter code');
    data.currency = currency;
  }
  if ('method' in body) {
    const rawMethod = str(body.method)?.toUpperCase();
    if (rawMethod && !METHODS.includes(rawMethod as PaymentMethod)) {
      throw new RouteError(400, `method must be one of ${METHODS.join(', ')}`);
    }
    data.method = rawMethod ? (rawMethod as PaymentMethod) : null;
  }
  if ('reference' in body) data.reference = str(body.reference) ?? null;
  if ('notes' in body) data.notes = str(body.notes) ?? null;
  if ('paidAt' in body) {
    const paidAtRaw = str(body.paidAt);
    const paidAt = paidAtRaw ? new Date(paidAtRaw) : null;
    if (!paidAt || Number.isNaN(paidAt.getTime())) throw new RouteError(400, 'paidAt must be a valid date');
    data.paidAt = paidAt;
  }
  if (Object.keys(data).length === 0) throw new RouteError(400, 'No editable fields provided');

  const count = await db.ownerPayout.updateMany({
    where: { id, organizationId: actor.organizationId },
    data,
  });
  if (count.count === 0) throw new RouteError(404, 'Remittance not found');

  await auditLog(actor, 'OWNER_PAYOUT', 'remittance.update', id, {
    fields: EDITABLE.filter((f) => f in body),
  });
  return db.ownerPayout.findUniqueOrThrow({ where: { id }, include: PAYOUT_INCLUDE });
}
