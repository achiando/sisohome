/* ── /api/remittances ─────────────────────────────────────────────────────────
 * Owner remittances — money paid out to owner parties per statement period.
 * GET lists payouts visible through property scope (derived via the owner's
 * ownership rows); POST records a new remittance (one per owner+month+ccy).
 *--------------------------------------------------------------------------*/

import { apiRoute, ok } from '@/lib/api-route';
import * as remittances from '@/lib/domain/remittance';

/** GET /api/remittances?month=YYYY-MM — remittances the actor can see. */
export const GET = apiRoute({
  permissions: 'remittance.list',
  async handler({ actor, query }) {
    const list = await remittances.listRemittances(actor, {
      month: query.get('month') ?? undefined,
    });
    return { remittances: list };
  },
});

/** POST /api/remittances — record a remittance to an owner party. */
export const POST = apiRoute({
  permissions: 'remittance.create',
  async handler({ actor, body }) {
    const input = await body();
    const payout = await remittances.createRemittance(actor, input);
    return ok({ remittance: payout }, { status: 201 });
  },
});
