/* ── GET /api/statements/owners ────────────────────────────────────────────────
 * Owner statements — per-owner monthly collection/expense/fee/remittance
 * projection over payments, expenses, ownerships and management agreements.
 * Gated on statement.read (held by owner + viewer roles in every org kind).
 *--------------------------------------------------------------------------*/

import { apiRoute } from '@/lib/api-route';
import * as statements from '@/lib/domain/owner-statement';

/** GET /api/statements/owners?month=YYYY-MM — owner statements for the period. */
export const GET = apiRoute({
  permissions: 'statement.read',
  async handler({ actor, query }) {
    const result = await statements.ownerStatements(actor, {
      month: query.get('month') ?? undefined,
    });
    return {
      month: result.month,
      periodStart: result.periodStart,
      periodEnd: result.periodEnd,
      owners: result.owners,
    };
  },
});
