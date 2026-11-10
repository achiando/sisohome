/**
 * Service rate card — what a service org (maintenance company, waste
 * collector, cleaning firm, landlord with contractors) charges clients.
 *
 * Org-scoped (NOT a property child): the card belongs to the service org
 * itself. `propertyId` optionally pins a rate to one client property —
 * stored as a plain reference (validated to exist, never joined for
 * display), so a rate can be drafted for a prospective client the org
 * can't fully see yet.
 *
 * Keys: service_rate.list (reads), service_rate.create / .update
 * (writes). Deactivate = PATCH active:false — history is kept.
 */

import { Prisma } from '@workspace/database';
import type { ServiceBillingUnit } from '@workspace/database';
import { db } from '@/lib/auth';
import { RouteError } from '@/lib/api-route';
import { auditLog } from './audit';
import type { ScopeActor } from './property-scope';

type Raw = Record<string, unknown>;

const BILLING_UNITS: ServiceBillingUnit[] = ['PER_JOB', 'PER_MONTH', 'PER_UNIT_MONTH', 'PER_SQFT_MONTH'];

function str(v: unknown): string | undefined {
  if (typeof v !== 'string') return undefined;
  const t = v.trim();
  return t === '' ? undefined : t;
}

function money(v: unknown, field: string): Prisma.Decimal {
  const n = Number(v);
  if (!Number.isFinite(n) || n <= 0) throw new RouteError(400, `${field} must be a positive number`);
  return new Prisma.Decimal(n.toFixed(2));
}

export async function listRates(actor: ScopeActor, opts: { propertyId?: string; activeOnly?: boolean } = {}) {
  return db.serviceRate.findMany({
    where: {
      organizationId: actor.organizationId,
      ...(opts.activeOnly ? { active: true } : {}),
      ...(opts.propertyId ? { propertyId: opts.propertyId } : {}),
    },
    orderBy: [{ active: 'desc' }, { name: 'asc' }],
  });
}

export async function createRate(actor: ScopeActor, raw: unknown) {
  const body = (raw ?? {}) as Raw;
  const name = str(body.name);
  if (!name) throw new RouteError(400, 'name is required');
  if (name.length > 120) throw new RouteError(400, 'name is too long');

  const propertyId = str(body.propertyId) ?? null;
  if (propertyId) {
    const property = await db.property.findUnique({ where: { id: propertyId }, select: { id: true } });
    if (!property) throw new RouteError(404, 'Property not found');
  }

  const billingUnit = (str(body.billingUnit)?.toUpperCase() ?? 'PER_JOB') as ServiceBillingUnit;
  if (!BILLING_UNITS.includes(billingUnit)) {
    throw new RouteError(400, `billingUnit must be one of ${BILLING_UNITS.join(', ')}`);
  }
  const currency = (str(body.currency)?.toUpperCase() ?? 'KES');
  if (currency.length !== 3) throw new RouteError(400, 'currency must be a 3-letter code');

  const created = await db.serviceRate.create({
    data: {
      organizationId: actor.organizationId,
      propertyId,
      name,
      description: str(body.description) ?? null,
      unitPrice: money(body.unitPrice, 'unitPrice'),
      currency,
      billingUnit,
      active: body.active !== false,
    },
  });
  await auditLog(actor, 'SERVICE_RATE', 'service_rate.create', created.id, {
    name,
    unitPrice: created.unitPrice.toString(),
    billingUnit,
  });
  return created;
}

export async function updateRate(actor: ScopeActor, id: string, raw: unknown) {
  const body = (raw ?? {}) as Raw;
  const existing = await db.serviceRate.findFirst({
    where: { id, organizationId: actor.organizationId },
    select: { id: true },
  });
  if (!existing) throw new RouteError(404, 'Rate not found');

  const data: Prisma.ServiceRateUpdateManyMutationInput = {};
  if ('name' in body) {
    const name = str(body.name);
    if (!name) throw new RouteError(400, 'name is required');
    data.name = name;
  }
  if ('description' in body) data.description = str(body.description) ?? null;
  if ('unitPrice' in body) data.unitPrice = money(body.unitPrice, 'unitPrice');
  if ('currency' in body) {
    const currency = str(body.currency)?.toUpperCase();
    if (!currency || currency.length !== 3) throw new RouteError(400, 'currency must be a 3-letter code');
    data.currency = currency;
  }
  if ('billingUnit' in body) {
    const billingUnit = str(body.billingUnit)?.toUpperCase() as ServiceBillingUnit;
    if (!BILLING_UNITS.includes(billingUnit)) {
      throw new RouteError(400, `billingUnit must be one of ${BILLING_UNITS.join(', ')}`);
    }
    data.billingUnit = billingUnit;
  }
  if ('propertyId' in body) {
    const propertyId = str(body.propertyId) ?? null;
    if (propertyId) {
      const property = await db.property.findUnique({ where: { id: propertyId }, select: { id: true } });
      if (!property) throw new RouteError(404, 'Property not found');
    }
    data.propertyId = propertyId;
  }
  if ('active' in body) data.active = body.active === true;
  if (Object.keys(data).length === 0) throw new RouteError(400, 'No fields to update');

  const result = await db.serviceRate.updateMany({
    where: { id: existing.id, organizationId: actor.organizationId },
    data,
  });
  if (result.count === 0) throw new RouteError(404, 'Rate not found');
  await auditLog(actor, 'SERVICE_RATE', 'service_rate.update', id, { fields: Object.keys(data) });
  return db.serviceRate.findUniqueOrThrow({ where: { id } });
}
