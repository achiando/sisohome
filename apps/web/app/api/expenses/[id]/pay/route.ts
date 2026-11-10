import { apiRoute, ok } from '@/lib/api-route';
import * as expenses from '@/lib/domain/expense';

/** POST /api/expenses/[id]/pay — APPROVED → PAID, stamps paidAt (409 otherwise). */
export const POST = apiRoute<{ id: string }>({
  permissions: 'expense.update',
  async handler({ actor, params }) {
    const expense = await expenses.payExpense(actor, params.id);
    return ok({ expense });
  },
});
