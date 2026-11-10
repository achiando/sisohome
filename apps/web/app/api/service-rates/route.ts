import { apiRoute, ok } from '@/lib/api-route';
import * as rates from '@/lib/domain/service-rate';

/** GET /api/service-rates — the caller org's rate card (?propertyId, ?activeOnly=1). */
export const GET = apiRoute({
  permissions: 'service_rate.list',
  async handler({ actor, query }) {
    const list = await rates.listRates(actor, {
      propertyId: query.get('propertyId') ?? undefined,
      activeOnly: query.get('activeOnly') === '1' || query.get('activeOnly') === 'true',
    });
    return { rates: list };
  },
});

/** POST /api/service-rates — add a rate-card entry. */
export const POST = apiRoute({
  permissions: 'service_rate.create',
  async handler({ actor, body }) {
    const input = await body();
    const rate = await rates.createRate(actor, input);
    return ok({ rate }, { status: 201 });
  },
});
