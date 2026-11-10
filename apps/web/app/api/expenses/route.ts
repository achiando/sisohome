import { apiRoute, ok } from '@/lib/api-route';
import * as expenses from '@/lib/domain/expense';

/**
 * GET /api/expenses — expense register (SUBMITTED first = approval queue).
 * Filters: propertyId, status, category, q (vendor/description/property).
 */
export const GET = apiRoute({
  permissions: 'expense.list',
  async handler({ actor, query }) {
    const list = await expenses.listExpenses(actor, {
      propertyId: query.get('propertyId') ?? undefined,
      status: query.get('status') ?? undefined,
      category: query.get('category') ?? undefined,
      q: query.get('q') ?? undefined,
    });
    return { expenses: list };
  },
});

/**
 * POST /api/expenses — submit a property expense (SUBMITTED until
 * `expense.approve` decides it).
 */
export const POST = apiRoute({
  permissions: 'expense.create',
  async handler({ actor, body }) {
    const input = await body();
    const expense = await expenses.createExpense(actor, input);
    return ok({ expense }, { status: 201 });
  },
});
