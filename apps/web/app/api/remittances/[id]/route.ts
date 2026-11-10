/* ── PATCH /api/remittances/[id] ──────────────────────────────────────────────
 * Correct a recorded remittance — recording org only (remittance.update).
 *--------------------------------------------------------------------------*/

import { apiRoute, ok } from '@/lib/api-route';
import * as remittances from '@/lib/domain/remittance';

/** PATCH /api/remittances/[id] — update amount/method/reference/paidAt/notes. */
export const PATCH = apiRoute<{ id: string }>({
  permissions: 'remittance.update',
  async handler({ actor, params, body }) {
    const input = await body();
    const payout = await remittances.updateRemittance(actor, params.id, input);
    return ok({ remittance: payout });
  },
});
