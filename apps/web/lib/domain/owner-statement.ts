/**
 * Owner statements — the monthly money report a portfolio org (or its
 * manager) hands to each property owner: rent & other collections,
 * approved/paid expenses, the management fee owed under the active
 * PropertyManagementAgreement, and the net remittance.
 *
 * This is a DERIVED projection — nothing is persisted. Collections come
 * from PaymentAllocation rows on payments received in the period (ledger
 * truth; unallocated cash is not attributed). Expenses come from
 * PropertyExpense in APPROVED/PAID status — TENANT-payer expenses still
 * count here because the matching recovery Charge lands in `otherIncome`,
 * so the pair nets to zero for the owner. The management fee is computed
 * from the agreement's structured feeBasis/feeValue fields.
 *
 * Attribution: a PropertyOwnership row with unitId=null is a
 * property-level share (weighted by sharePercent, default 100%); a row
 * with unitId set claims that unit's scoped amounts in full. Mixed
 * whole-property + strata ownership on one property is approximated —
 * statements are informational, not a ledger.
 */

import { db } from '@/lib/auth';
import { RouteError } from '@/lib/api-route';
import { propertyScopeWhere, type ScopeActor } from './property-scope';

export interface StatementCurrencyTotals {
  rentCollected: number;
  otherIncome: number;
  expenses: number;
  managementFee: number;
  netRemittance: number;
}

export interface OwnerStatementProperty {
  propertyId: string;
  propertyName: string;
  propertyCode: string | null;
  /** 'WHOLE' when a property-level ownership row exists, else 'UNITS'. */
  ownership: 'WHOLE' | 'UNITS';
  /** Effective share applied to property-level amounts (null → 100). */
  sharePercent: number | null;
  unitsOwned: number;
  byCurrency: Record<string, StatementCurrencyTotals>;
}

export interface OwnerStatement {
  ownerPartyId: string;
  ownerName: string;
  partyType: string;
  properties: OwnerStatementProperty[];
  propertyCount: number;
  totals: Record<string, StatementCurrencyTotals>;
}

export interface OwnerStatementsResult {
  month: string;
  periodStart: string;
  periodEnd: string;
  owners: OwnerStatement[];
}

const MONTH_RE = /^(\d{4})-(\d{2})$/;

function monthBounds(month: string): { start: Date; end: Date } {
  const m = MONTH_RE.exec(month);
  if (!m) throw new RouteError(400, 'month must be YYYY-MM');
  const start = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, 1));
  const end = new Date(Date.UTC(Number(m[1]), Number(m[2]), 1));
  return { start, end };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function emptyTotals(): StatementCurrencyTotals {
  return { rentCollected: 0, otherIncome: 0, expenses: 0, managementFee: 0, netRemittance: 0 };
}

function addTo(map: Map<string, StatementCurrencyTotals>, currency: string, patch: Partial<StatementCurrencyTotals>) {
  const cur = map.get(currency) ?? emptyTotals();
  cur.rentCollected += patch.rentCollected ?? 0;
  cur.otherIncome += patch.otherIncome ?? 0;
  cur.expenses += patch.expenses ?? 0;
  cur.managementFee += patch.managementFee ?? 0;
  map.set(currency, cur);
}

function finalize(map: Map<string, StatementCurrencyTotals>): Record<string, StatementCurrencyTotals> {
  const out: Record<string, StatementCurrencyTotals> = {};
  for (const [currency, t] of map) {
    out[currency] = {
      rentCollected: round2(t.rentCollected),
      otherIncome: round2(t.otherIncome),
      expenses: round2(t.expenses),
      managementFee: round2(t.managementFee),
      netRemittance: round2(t.rentCollected + t.otherIncome - t.expenses - t.managementFee),
    };
  }
  return out;
}

type MoneyRow = { propertyId: string; unitId: string | null; currency: string; amount: number };

export async function ownerStatements(
  actor: ScopeActor,
  opts: { month?: string } = {},
): Promise<OwnerStatementsResult> {
  const now = new Date();
  const month = opts.month ?? `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
  const { start: periodStart, end: periodEnd } = monthBounds(month);

  // Properties the actor can see — own portfolio, managed, staff-assigned,
  // or reached via an assigned work order.
  const properties = await db.property.findMany({
    where: propertyScopeWhere(actor),
    select: { id: true, name: true, code: true, currency: true, status: true },
    orderBy: { name: 'asc' },
  });
  const propertyIds = properties.map((p) => p.id);
  const propById = new Map(properties.map((p) => [p.id, p]));
  if (propertyIds.length === 0) {
    return { month, periodStart: periodStart.toISOString(), periodEnd: periodEnd.toISOString(), owners: [] };
  }

  const [ownerships, payments, expenses, agreements, unitCounts] = await Promise.all([
    db.propertyOwnership.findMany({
      where: {
        propertyId: { in: propertyIds },
        startsAt: { lt: periodEnd },
        OR: [{ endsAt: null }, { endsAt: { gte: periodStart } }],
      },
      select: {
        propertyId: true,
        unitId: true,
        sharePercent: true,
        // propertyId is nullable on unit-level (strata) rows — resolve it
        // through the unit when absent.
        unit: { select: { propertyId: true } },
        ownerParty: { select: { id: true, name: true, partyType: true } },
      },
    }),
    db.payment.findMany({
      where: { propertyId: { in: propertyIds }, receivedAt: { gte: periodStart, lt: periodEnd } },
      select: {
        currency: true,
        allocations: {
          select: {
            amount: true,
            charge: { select: { propertyId: true, unitId: true, chargeType: true } },
          },
        },
      },
    }),
    db.propertyExpense.findMany({
      where: {
        propertyId: { in: propertyIds },
        status: { in: ['APPROVED', 'PAID'] },
        incurredAt: { gte: periodStart, lt: periodEnd },
      },
      select: { propertyId: true, unitId: true, amount: true, currency: true },
    }),
    db.propertyManagementAgreement.findMany({
      where: {
        propertyId: { in: propertyIds },
        status: 'ACTIVE',
        startsAt: { lt: periodEnd },
        OR: [{ endsAt: null }, { endsAt: { gte: periodStart } }],
      },
      select: {
        propertyId: true,
        ownerPartyId: true,
        feeBasis: true,
        feeValue: true,
        feeCurrency: true,
      },
    }),
    db.unit.groupBy({
      by: ['propertyId'],
      where: { propertyId: { in: propertyIds } },
      _count: { _all: true },
    }),
  ]);

  const totalUnitsByProperty = new Map(unitCounts.map((u) => [u.propertyId, u._count._all]));

  // ── ownership index: propertyId → rows ──────────────────────────────────
  type OwnRow = { ownerPartyId: string; ownerName: string; partyType: string; unitId: string | null; sharePercent: number | null };
  const ownByProperty = new Map<string, OwnRow[]>();
  const ownerMeta = new Map<string, { name: string; partyType: string }>();
  for (const o of ownerships) {
    const ownerPartyId = o.ownerParty.id;
    const propertyId = o.propertyId ?? o.unit?.propertyId ?? null;
    if (!propertyId) continue;
    ownerMeta.set(ownerPartyId, { name: o.ownerParty.name, partyType: o.ownerParty.partyType });
    const row: OwnRow = {
      ownerPartyId,
      ownerName: o.ownerParty.name,
      partyType: o.ownerParty.partyType,
      unitId: o.unitId,
      sharePercent: o.sharePercent === null ? null : Number(o.sharePercent),
    };
    const list = ownByProperty.get(propertyId) ?? [];
    list.push(row);
    ownByProperty.set(propertyId, list);
  }

  // ── money rows: collections (rent vs other) and expenses ────────────────
  const collections: (MoneyRow & { isRent: boolean })[] = [];
  for (const payment of payments) {
    for (const alloc of payment.allocations) {
      collections.push({
        propertyId: alloc.charge.propertyId,
        unitId: alloc.charge.unitId,
        currency: payment.currency,
        amount: Number(alloc.amount),
        isRent: alloc.charge.chargeType === 'RENT',
      });
    }
  }

  const expenseRows: MoneyRow[] = expenses.map((e) => ({
    propertyId: e.propertyId,
    unitId: e.unitId,
    currency: e.currency,
    amount: Number(e.amount),
  }));

  // ── attribute money to owners ────────────────────────────────────────────
  // ownerPartyId → propertyId → currency → totals
  const attributed = new Map<string, Map<string, Map<string, StatementCurrencyTotals>>>();

  function attribute(row: MoneyRow, patchFor: (isRent: boolean) => Partial<StatementCurrencyTotals>, isRent = false) {
    const rows = ownByProperty.get(row.propertyId);
    if (!rows) return;
    for (const own of rows) {
      const unitMatch = own.unitId !== null && own.unitId === row.unitId;
      const propMatch = own.unitId === null;
      if (!unitMatch && !propMatch) continue;
      const share = unitMatch ? 1 : (own.sharePercent ?? 100) / 100;
      const amount = row.amount * share;
      if (amount === 0) continue;
      let byProp = attributed.get(own.ownerPartyId);
      if (!byProp) {
        byProp = new Map();
        attributed.set(own.ownerPartyId, byProp);
      }
      let byCur = byProp.get(row.propertyId);
      if (!byCur) {
        byCur = new Map();
        byProp.set(row.propertyId, byCur);
      }
      const scaled: Partial<StatementCurrencyTotals> = {};
      for (const [k, v] of Object.entries(patchFor(isRent))) {
        if (typeof v === 'number') (scaled as Record<string, number>)[k] = v * share;
      }
      addTo(byCur, row.currency, scaled);
    }
  }

  collections.forEach((row) => {
    attribute(row, (r) => (r ? { rentCollected: row.amount } : { otherIncome: row.amount }), row.isRent);
  });
  for (const row of expenseRows) {
    attribute(row, () => ({ expenses: row.amount }));
  }

  // ── management fees ─────────────────────────────────────────────────────
  const agreementByPair = new Map<string, (typeof agreements)[number]>();
  for (const a of agreements) {
    const key = `${a.propertyId}:${a.ownerPartyId}`;
    if (!agreementByPair.has(key)) agreementByPair.set(key, a);
  }

  for (const [key, agreement] of agreementByPair) {
    const sep = key.indexOf(':');
    const propertyId = key.slice(0, sep);
    const ownerPartyId = key.slice(sep + 1);
    const byProp = attributed.get(ownerPartyId);
    const byCur = byProp?.get(propertyId);
    if (!byCur) continue; // no ownership attribution → nothing to fee against

    const ownRows = (ownByProperty.get(propertyId) ?? []).filter((r) => r.ownerPartyId === ownerPartyId);
    const hasWhole = ownRows.some((r) => r.unitId === null);
    const ownedUnits = hasWhole
      ? (totalUnitsByProperty.get(propertyId) ?? 0)
      : new Set(ownRows.map((r) => r.unitId).filter(Boolean)).size;

    const feeCur = agreement.feeCurrency ?? propById.get(propertyId)?.currency ?? 'KES';
    const feeValue = agreement.feeValue === null ? 0 : Number(agreement.feeValue);
    let fee = 0;
    if (agreement.feeBasis === 'PERCENT_OF_RENT') {
      // % of the owner's attributed rent collections in the fee currency.
      const rent = byCur.get(feeCur)?.rentCollected ?? 0;
      fee = (rent * feeValue) / 100;
    } else if (agreement.feeBasis === 'FIXED_PER_UNIT') {
      fee = feeValue * ownedUnits;
    } else if (agreement.feeBasis === 'FIXED_PER_PROPERTY') {
      fee = feeValue;
    }
    if (fee !== 0) addTo(byCur, feeCur, { managementFee: fee });
  }

  // ── assemble per-owner statements ───────────────────────────────────────
  const owners: OwnerStatement[] = [];
  for (const [ownerPartyId, byProp] of attributed) {
    const meta = ownerMeta.get(ownerPartyId);
    if (!meta) continue;
    const propLines: OwnerStatementProperty[] = [];
    const totals = new Map<string, StatementCurrencyTotals>();

    for (const [propertyId, byCurMap] of byProp) {
      const prop = propById.get(propertyId);
      if (!prop) continue;
      const ownRows = (ownByProperty.get(propertyId) ?? []).filter((r) => r.ownerPartyId === ownerPartyId);
      const hasWhole = ownRows.some((r) => r.unitId === null);
      const ownedUnits = hasWhole
        ? (totalUnitsByProperty.get(propertyId) ?? 0)
        : new Set(ownRows.map((r) => r.unitId).filter(Boolean)).size;
      const share = ownRows.find((r) => r.unitId === null)?.sharePercent ?? null;

      const byCurrency = finalize(byCurMap);
      propLines.push({
        propertyId,
        propertyName: prop.name,
        propertyCode: prop.code,
        ownership: hasWhole ? 'WHOLE' : 'UNITS',
        sharePercent: share,
        unitsOwned: ownedUnits,
        byCurrency,
      });
      for (const [cur, t] of byCurMap) {
        const agg = totals.get(cur) ?? emptyTotals();
        agg.rentCollected += t.rentCollected;
        agg.otherIncome += t.otherIncome;
        agg.expenses += t.expenses;
        agg.managementFee += t.managementFee;
        totals.set(cur, agg);
      }
    }

    propLines.sort((a, b) => a.propertyName.localeCompare(b.propertyName));
    owners.push({
      ownerPartyId,
      ownerName: meta.name,
      partyType: meta.partyType,
      properties: propLines,
      propertyCount: propLines.length,
      totals: finalize(totals),
    });
  }

  owners.sort((a, b) => a.ownerName.localeCompare(b.ownerName));

  return {
    month,
    periodStart: periodStart.toISOString(),
    periodEnd: periodEnd.toISOString(),
    owners,
  };
}
