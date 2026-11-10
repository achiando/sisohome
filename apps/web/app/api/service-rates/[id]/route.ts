import { apiRoute, RouteError } from '@/lib/api-route';
import * as rates from '@/lib/domain/service-rate';

/** PATCH /api/service-rates/[id] — edit fields / deactivate (active:false). */
export const PATCH = apiRoute<{ id: string }>({
  permissions: 'service_rate.update',
  async handler({ actor, params, body }) {
    const input = await body();
    if (!input || typeof input !== 'object') throw new RouteError(400, 'Invalid payload');
    const rate = await rates.updateRate(actor, params.id, input);
    return { rate };
  },
});
