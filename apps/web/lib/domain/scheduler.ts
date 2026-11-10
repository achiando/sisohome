/**
 * Scheduled jobs — run from `/api/cron/run`, which GitHub Actions calls on
 * a schedule (see .github/workflows/scheduled-jobs.yml). No session exists
 * here: each job walks organizations, acts as each org's first active
 * member (the system actor) and delivers results as in-app notifications —
 * never email.
 *
 * Every job accepts optional `{ organizationId, propertyId, month }`
 * filters so ops can re-run a single scope and smokes don't touch other
 * orgs' dev data.
 */
import { db } from '@/lib/auth';
import { RouteError } from '@/lib/api-route';

import { generateMonthlyCharges } from './monthly';
import { notifyOrgUsersOnce } from './notification';
import { computeNextDue } from './maintenance-constants';
import { auditLog } from './audit';
import { propertyScopeWhere, type ScopeActor } from './property-scope';

export type JobFilter = {
  organizationId?: string;
  propertyId?: string;
  month?: string;
};

export type JobSummary = {
  job: string;
  orgs: number;
  properties: number;
  chargesCreated: number;
  chargesSkipped: number;
  workOrdersCreated: number;
  notifications: number;
  errors: string[];
};

export const SCHEDULED_JOBS = ['generate-charges', 'lease-expiry', 'due-schedules'] as const;
export type ScheduledJobName = (typeof SCHEDULED_JOBS)[number];

/** Lease-expiry notification windows, in days before endsAt. */
const EXPIRY_WINDOWS = [60, 30, 7] as const;

const DAY_MS = 24 * 60 * 60 * 1000;

function errText(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

async function targetOrgIds(filter: JobFilter): Promise<string[]> {
  if (filter.organizationId) return [filter.organizationId];
  const orgs = await db.organization.findMany({ select: { id: true }, orderBy: { createdAt: 'asc' } });
  return orgs.map((o) => o.id);
}

/** The org's first active member — every audit row points at a real user. */
async function systemActor(orgId: string): Promise<ScopeActor | null> {
  const member = await db.organizationMember.findFirst({
    where: { organizationId: orgId, status: 'ACTIVE' },
    orderBy: { createdAt: 'asc' },
    select: { userId: true },
  });
  return member ? { userId: member.userId, organizationId: orgId } : null;
}

function emptySummary(job: string): JobSummary {
  return {
    job,
    orgs: 0,
    properties: 0,
    chargesCreated: 0,
    chargesSkipped: 0,
    workOrdersCreated: 0,
    notifications: 0,
    errors: [],
  };
}

/**
 * Monthly charge generation across scoped properties (idempotent per
 * property+month). Writes one summary notification per org that had
 * anything generated, deduped on the run month.
 */
export async function runGenerateCharges(filter: JobFilter = {}): Promise<JobSummary> {
  const summary = emptySummary('generate-charges');
  const month = filter.month ?? new Date().toISOString().slice(0, 7);
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
    throw new RouteError(400, 'month must be YYYY-MM');
  }
  const orgIds = await targetOrgIds(filter);
  summary.orgs = orgIds.length;

  for (const orgId of orgIds) {
    const actor = await systemActor(orgId);
    if (!actor) {
      summary.errors.push(`org ${orgId}: no active member to act as`);
      continue;
    }
    const properties = await db.property.findMany({
      where: {
        AND: [propertyScopeWhere(actor), ...(filter.propertyId ? [{ id: filter.propertyId }] : [])],
      },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    });
    summary.properties += properties.length;

    let orgCreated = 0;
    for (const property of properties) {
      try {
        const result = await generateMonthlyCharges(actor, { propertyId: property.id, month });
        const created = result.rentCreated + result.utilitiesCreated;
        orgCreated += created;
        summary.chargesCreated += created;
        summary.chargesSkipped += result.rentSkipped + result.utilitiesSkipped;
      } catch (err) {
        summary.errors.push(`${property.name}: ${errText(err)}`);
      }
    }

    if (orgCreated > 0) {
      try {
        summary.notifications += await notifyOrgUsersOnce(
          orgId,
          'charge.list',
          `charges:${month}`,
          {
            type: 'cron.generate_charges',
            title: `Charges generated for ${month}`,
            body: `${orgCreated} new charge${orgCreated === 1 ? '' : 's'} posted. Review them in Finances.`,
            link: '/finances',
            metadata: { month, created: orgCreated },
          },
        );
      } catch (err) {
        summary.errors.push(`org ${orgId}: summary notification failed: ${errText(err)}`);
      }
    }
  }
  return summary;
}

/**
 * Lease-expiry alerts — leases ending within 60 days (ACTIVE/ENDING)
 * notify the org's lease.list holders once per window (60/30/7 days).
 */
export async function runLeaseExpiryAlerts(filter: JobFilter = {}): Promise<JobSummary> {
  const summary = emptySummary('lease-expiry');
  const orgIds = await targetOrgIds(filter);
  summary.orgs = orgIds.length;

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const horizon = new Date(startOfToday.getTime() + EXPIRY_WINDOWS[0] * DAY_MS);

  for (const orgId of orgIds) {
    const actor = await systemActor(orgId);
    if (!actor) {
      summary.errors.push(`org ${orgId}: no active member to act as`);
      continue;
    }

    const leases = await db.lease.findMany({
      where: {
        AND: [
          { property: propertyScopeWhere(actor) },
          ...(filter.propertyId ? [{ propertyId: filter.propertyId }] : []),
          { status: { in: ['ACTIVE', 'ENDING'] } },
          { endsAt: { not: null, gte: startOfToday, lte: horizon } },
        ],
      },
      select: {
        id: true,
        endsAt: true,
        property: { select: { name: true } },
        units: {
          select: { unit: { select: { unitRef: true, label: true } } },
          take: 2,
        },
      },
      orderBy: { endsAt: 'asc' },
    });

    for (const lease of leases) {
      if (!lease.endsAt) continue;
      const endStart = new Date(
        lease.endsAt.getFullYear(),
        lease.endsAt.getMonth(),
        lease.endsAt.getDate(),
      );
      const daysLeft = Math.round((endStart.getTime() - startOfToday.getTime()) / DAY_MS);
      const window = EXPIRY_WINDOWS.find((w) => daysLeft <= w);
      if (!window) continue;

      const unitLabels = lease.units
        .map((lu) => lu.unit.label ?? lu.unit.unitRef)
        .join(', ');
      const when =
        daysLeft <= 0
          ? 'ends today'
          : `ends in ${daysLeft} day${daysLeft === 1 ? '' : 's'}`;

      try {
        summary.notifications += await notifyOrgUsersOnce(
          orgId,
          'lease.list',
          `lease:${lease.id}:${window}`,
          {
            type: 'lease_expiring',
            title: `Lease ${when} — ${lease.property.name}`,
            body: unitLabels ? `Unit ${unitLabels} · ends ${lease.endsAt.toISOString().slice(0, 10)}` : `Ends ${lease.endsAt.toISOString().slice(0, 10)}`,
            link: `/leasing/leases/${lease.id}`,
            metadata: { leaseId: lease.id, window, endsAt: lease.endsAt.toISOString() },
          },
        );
      } catch (err) {
        summary.errors.push(`lease ${lease.id}: ${errText(err)}`);
      }
    }
  }
  return summary;
}

/**
 * Due recurring schedules → materialize a work order. Schedules whose
 * `nextDueAt` has passed get one PENDING work order per run (earliest
 * missed occurrence), then `nextDueAt` advances past `now` — catch-up
 * never spams one WO per missed occurrence. Idempotent via a
 * `due:<date>` marker in the description so re-runs don't double-create.
 * Works for every ScheduleKind incl. waste-collection jobs booked as
 * MAINTENANCE/OTHER — an MM company's assigned technician sees it through
 * the normal work-order assignment arm.
 */
async function runDueSchedules(filter: JobFilter): Promise<JobSummary> {
  const summary = emptySummary('due-schedules');
  const now = new Date();
  const orgIds = await targetOrgIds(filter);
  summary.orgs = orgIds.length;

  const OPEN_WO_STATUSES = ['PENDING', 'AUTHORIZED', 'SCHEDULED', 'IN_PROGRESS', 'ON_HOLD'] as const;

  for (const orgId of orgIds) {
    const actor = await systemActor(orgId);
    if (!actor) continue;

    const schedules = await db.recurringSchedule.findMany({
      where: {
        isActive: true,
        nextDueAt: { lte: now },
        property: {
          portfolioOrganizationId: orgId,
          status: { not: 'ARCHIVED' },
        },
        ...(filter.propertyId ? { propertyId: filter.propertyId } : {}),
      },
      select: {
        id: true,
        title: true,
        kind: true,
        frequency: true,
        nextDueAt: true,
        endDate: true,
        propertyId: true,
        unitId: true,
        assigneeUserId: true,
        property: { select: { id: true, name: true, portfolioOrganizationId: true } },
      },
    });

    for (const schedule of schedules) {
      try {
        const due = schedule.nextDueAt;
        if (!due) continue;
        const dueKey = due.toISOString().slice(0, 10);
        const portfolioOrgId = schedule.property.portfolioOrganizationId;
        const marker = `schedule:${schedule.id} due:${dueKey}`;

        // Idempotency: an open WO already carrying this occurrence's marker.
        const existing = await db.workOrder.findFirst({
          where: {
            propertyId: schedule.propertyId,
            unitId: schedule.unitId,
            status: { in: [...OPEN_WO_STATUSES] },
            description: { contains: marker },
          },
          select: { id: true },
        });

        if (!existing) {
          const wo = await db.workOrder.create({
            data: {
              organizationId: portfolioOrgId,
              propertyId: schedule.propertyId,
              unitId: schedule.unitId,
              title: schedule.title,
              description: `Recurring ${schedule.kind.toLowerCase()} schedule — ${schedule.property.name}. [${marker}]`,
              priority: 'MEDIUM',
              status: 'PENDING',
              scheduledFor: due,
            },
          });
          summary.workOrdersCreated += 1;

          // Carry the schedule's assignee onto the job when they're an
          // active member of some org — cross-org MM assignments keep
          // assigneeOrganizationId so the MM org can see the job.
          if (schedule.assigneeUserId) {
            const membership = await db.organizationMember.findFirst({
              where: { userId: schedule.assigneeUserId, status: 'ACTIVE' },
              select: { organizationId: true },
            });
            if (membership) {
              await db.workOrderAssignment.create({
                data: {
                  organizationId: portfolioOrgId,
                  workOrderId: wo.id,
                  assigneeUserId: schedule.assigneeUserId,
                  assigneeOrganizationId:
                    membership.organizationId === portfolioOrgId ? null : membership.organizationId,
                },
              });
            }
          }

          await auditLog(
            actor,
            'WORK_ORDER',
            'work_order.create',
            wo.id,
            { propertyId: schedule.propertyId, source: 'recurring-schedule', scheduleId: schedule.id, due: dueKey },
            portfolioOrgId,
          );
        }

        // Advance past `now`; deactivate once endDate has passed.
        let next = computeNextDue(due, schedule.frequency);
        while (next <= now && (!schedule.endDate || next <= schedule.endDate)) {
          next = computeNextDue(next, schedule.frequency);
        }
        const expired = Boolean(schedule.endDate && next > schedule.endDate);
        await db.recurringSchedule.update({
          where: { id: schedule.id },
          data: { nextDueAt: expired ? schedule.endDate : next, isActive: expired ? false : true },
        });

        summary.notifications += await notifyOrgUsersOnce(
          portfolioOrgId,
          'work_order.list',
          `schedule:${schedule.id}:${dueKey}`,
          {
            type: 'schedule.due',
            title: `Scheduled work due — ${schedule.title}`,
            body: `${schedule.property.name} · due ${dueKey}`,
            link: '/maintenance/work-orders',
            metadata: { scheduleId: schedule.id, workOrderId: existing?.id ?? null },
          },
        );
        summary.properties += 1;
      } catch (err) {
        summary.errors.push(`schedule ${schedule.id}: ${errText(err)}`);
      }
    }
  }
  return summary;
}

/**
 * Entry point for the cron route: `job` is 'all' (default) or one of
 * SCHEDULED_JOBS. Filters pass through.
 */
export async function runScheduledJob(
  job: string,
  filter: JobFilter = {},
): Promise<{ job: string; ranAt: string; results: JobSummary[] }> {
  const name = (job || 'all').trim();
  if (name !== 'all' && !SCHEDULED_JOBS.includes(name as ScheduledJobName)) {
    throw new RouteError(400, `Unknown job "${name}" — use "all" or one of: ${SCHEDULED_JOBS.join(', ')}`);
  }

  const results: JobSummary[] = [];
  if (name === 'all' || name === 'generate-charges') {
    results.push(await runGenerateCharges(filter));
  }
  if (name === 'all' || name === 'lease-expiry') {
    results.push(await runLeaseExpiryAlerts(filter));
  }
  if (name === 'all' || name === 'due-schedules') {
    results.push(await runDueSchedules(filter));
  }
  return { job: name, ranAt: new Date().toISOString(), results };
}
