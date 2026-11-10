import { apiRoute, ok } from '@/lib/api-route';
import * as expenses from '@/lib/domain/expense';

/** POST /api/expenses/[id]/approve — SUBMITTED → APPROVED (409 otherwise). */
export const POST = apiRoute<{ id: string }>({
  permissions: 'expense.approve',
  async handler({ actor, params }) {
    const expense = await expenses.decideExpense(actor, params.id, 'APPROVED');
    return ok({ expense });
  },
});
