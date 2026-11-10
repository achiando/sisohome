import { apiRoute, RouteError } from '@/lib/api-route';
import * as expenses from '@/lib/domain/expense';

/** PATCH /api/expenses/[id] — edit fields while SUBMITTED (expense.update). */
export const PATCH = apiRoute<{ id: string }>({
  permissions: 'expense.update',
  async handler({ actor, params, body }) {
    const input = await body();
    if (!input || typeof input !== 'object') throw new RouteError(400, 'Invalid payload');
    const expense = await expenses.updateExpense(actor, params.id, input);
    return { expense };
  },
});
