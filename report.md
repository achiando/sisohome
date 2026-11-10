# SisoHome — Domain Fitness Audit

**Date:** 2026-11-08 · **Scope:** `apps/web` pages + `packages/database/prisma/schema.prisma` + org-kind role templates (`org-kind-templates.ts`) · **Method:** static review of pages, ~140 API routes, schema models/enums, cron jobs, nav config.

**Verdict:** The multi-tenant spine is strong — tenancy scoping (permission ∧ relationship), lease lifecycle, ledger with derived balances, tenant portal, payment claims, and the cross-org maintenance-company assignment model are all well designed. The gaps are concentrated in **operations depth** (assets, vendors, schedules, SLAs) and **money-out flows** (owner statements, deposits, fees), plus a handful of dead UI surfaces.

---

## 0. Cross-cutting defects (affect every org kind)

| # | Issue | Where |
|---|-------|-------|
| X1 | Help & Support nav links `/guide`, `/faq`, `/support` — **pages do not exist** (404s for every user) | `apps/web/components/shell/nav-config.ts:100-107` |
| ~~X2~~ | ~~"Waste Collection Schedule" widget … dead demo code~~ **FIXED 2026-11-08** — widget replaced with a real card linking to Recurring schedules; `?kind=waste` preset on `/maintenance/schedule/new` pre-fills a weekly waste-collection job (kind stays `MAINTENANCE` — no schema change) | `apps/web/app/(dashboard)/maintenance/page.tsx` |
| X3 | Orphaned duplicate route `/properties/[propertyId]` — zero inbound links; canonical detail is `/portfolio/[propertyId]` | `apps/web/app/(dashboard)/properties/[propertyId]/page.tsx` |
| X4 | Overview `/` is a skeleton — only an "Your access" card; no KPIs, alerts, or action queue despite all the data APIs existing | `apps/web/app/(dashboard)/page.tsx` |
| X5 | Settings → Integrations renders a placeholder | `apps/web/app/(dashboard)/settings/integrations/page.tsx` |
| ~~X6~~ | ~~`RecurringSchedule` rows never materialize~~ **FIXED 2026-11-08** — new `due-schedules` cron job materializes a PENDING work order per due schedule (idempotent via `due:<date>` marker, carries assignee incl. cross-org MM assignment, advances `nextDueAt`, deactivates past `endDate`); runs daily via GitHub Actions | `apps/web/lib/domain/scheduler.ts` · `.github/workflows/scheduled-jobs.yml` |
| X7 | Reports = 3 aggregate cards + CSV. No rent-roll export surface, no arrears aging, no per-property maintenance-cost report | `apps/web/app/(dashboard)/reports/page.tsx` |
| X8 | No outbound tenant comms — `Tenant.preferredChannel` defaults to WHATSAPP but nothing sends SMS/WhatsApp/email; `Notification` is in-app only | schema + `apps/web/app/api/notifications` |

---

## 1. LANDLORD (self-managed)

**What works:** full property/unit/lease/ledger stack, tenant portal with payment claims, M-Pesa import + matching, signed lease agreements, documents library, calendar, basic sales pipeline.

**Weaknesses:**

| Severity | Gap |
|---|---|
| HIGH | **No meter readings / consumption billing.** `ChargeType` has WATER/ELECTRICITY/GARBAGE but charges only come from flat `ChargeSchedule` amounts. Water & power recovery — the biggest recurring billing argument in Kenyan rentals — is impossible. Needs a `MeterReading` model + proration. |
| HIGH | **No deposit lifecycle.** `Lease.depositMonths`/`LeaseUnit.depositAmount` capture intent only — no Deposit model, no receipt, no move-out deductions, no refund workflow. Deposits are the #1 landlord dispute source. |
| HIGH | **No rent escalation / review mechanism.** `ChargeSchedule.amount` is fixed forever; no escalation %, review date, or annual-increment workflow. |
| MED | **No move-in/move-out inspection linkage.** `Inspection` exists with kinds, but nothing ties an inspection to a lease boundary event or requires one before deposit refund. |
| MED | **Dead UI surfaces** (X1–X5) hit landlords hardest — they're the least technical users and land on the empty Overview. |
| MED | **No arrears/collections workflow.** Dues + reminders exist, but no aging buckets, no penalty automation beyond a manual `LATE_FEE` charge type, no payment-plan tracking. |
| LOW | No asset register (borehole, gate motor, borehole pump) — breakdown history lives only in free-text ticket findings. |
| LOW | No insurance/rates permit expiry tracking feeding the calendar (only lease/WO/inspection/recurring events exist). |

## 2. PROPERTY_MANAGEMENT (manages for owners)

Everything the landlord has, **plus** these PM-specific gaps:

| Severity | Gap |
|---|---|
| **HIGH** | **Owner statements + remittances — DONE 2026-11-08.** `GET /api/statements/owners?month=` + `/reports/owner-statements`: derived per-owner statement (rent/other collections, APPROVED+PAID expenses, mgmt fee from `feeBasis`, net remittance, per-currency) scoped by `propertyScopeWhere`, gated `statement.read`, CSV export. `OwnerPayout` model + `/api/remittances` tracks money actually paid out per owner+month+currency (derived cross-org visibility via ownership → scoped properties; `remittance.*` permissions). **Remaining:** no persisted period-close snapshots, no owner portal delivery, fee is computed but not auto-posted/billed, no scheduled monthly delivery. |
| ~~**CRITICAL**~~ | ~~**No management-fee model.**~~ **PARTIALLY FIXED 2026-11-08** — `PropertyManagementAgreement` gained `feeBasis` (NONE / PERCENT_OF_RENT / FIXED_PER_UNIT / FIXED_PER_PROPERTY) + `feeValue` + `feeCurrency`, editable on create/edit agreement. Remaining: no fee *billing* — nothing auto-posts the PM's fee as an expense/charge, and owner statements still don't exist. |
| HIGH | **No owner portal.** Owners are `PropertyOwnerParty` records (person/company) with no login path — owners can't see statements, approve expenses, or view their property. Only tenants have a portal. |
| HIGH | **Reports too thin for PM reporting obligations** — no owner-ready exports, no trust-account style reconciliation (owner money vs PM money commingling is a real legal issue; `LedgerAccount` exists per property but there's no segregation view). |
| MED | Same meter-reading / deposit / escalation gaps as landlord — PMs manage at scale so these hurt more. |
| MED | **Maintenance coordination is one-directional.** PM can assign work orders to MM orgs (`WorkOrderAssignment.assigneeOrganizationId`) but has **no visibility into the MM's progress, quotes, or costs** beyond assignment status — no quote-request/approve-cost workflow back to the owner. |
| MED | `PropertyManagementAgreement.scope` Json is unvalidated free-form — no structured service catalog (which services are included/excluded per agreement). |
| LOW | Strata/multi-owner ownership model exists (`PropertyOwnership` unit-factor) — good — but no AGM/levy resolution workflow for joint owners. |

## 3. MAINTENANCE_COMPANY (service business)

**What works:** cross-org work-order assignment (`WorkOrderAssignment.assigneeOrganizationId` = the MM org), role set is sensible (owner/admin/coordinator/technician/viewer), technicians get work-order update + inspection keys, work orders reachable through `propertyScopeWhere` arm 4.

**Weaknesses — this is the weakest-served org kind:**

| Severity | Gap |
|---|---|
| ~~**CRITICAL**~~ | ~~**No way to bill clients.**~~ **PARTIALLY FIXED 2026-11-08** — `ServiceRate` model + `/maintenance/rates` rate card (`service_rate.*` keys, MM coordinator/owner + PM/landlord managers) gives "how much we charge"; `WorkOrder.chargeAmount`/`billedAt` records client-facing revenue vs `finalCost` cost. Remaining: no invoice/quote entity — nothing generates a client-facing bill or tracks payment from the client org. |
| **CRITICAL** | **No vendor/contractor/subcontractor directory.** No model for the MM's own suppliers, no subcontractor assignment, no parts/materials tracking on work orders (only a single `finalCost` decimal). |
| HIGH | **No SLA or response-time tracking.** No `dueAt`, no acknowledgement window, no breach reporting — clients judge maintenance companies on response time and the system can't measure it. |
| ~~HIGH~~ | ~~Recurring schedules don't fire~~ (X6) **FIXED 2026-11-08** — `due-schedules` cron materializes work orders daily; MM assignees get cross-org `WorkOrderAssignment` rows automatically |
| HIGH | **No asset register** — can't track equipment across client sites, no service history per asset, no warranty expiry. Inspections are free-text `findings` with no checklist template. |
| HIGH | **No job costing / profitability.** No link from `WorkOrder` to materials/labor/expenses — can't answer "was job #447 profitable?" `finalCost` is one number with no breakdown. |
| MED | **Technician UX is thin** — field techs get keys but there's no mobile-first "my jobs today" view; the board is office-oriented. No offline support, no photo-on-completion requirement (documents can attach but nothing enforces evidence). |
| MED | **No client (landlord/PM org) communication channel** — MM can't message the client org about a job; only ticket notes exist, scoped to the portfolio org's tenant/staff. |
| MED | No quotation → approval → work-order flow. Work orders go PENDING→AUTHORIZED but there's no quote entity the client approves with a price. |
| ~~MED~~ | ~~Dead waste-schedule widget (X2)~~ **FIXED 2026-11-08** — replaced with a link card; waste collection is now a real recurring-schedule preset that generates assigned work orders |
| LOW | No staff scheduling/dispatch view (who's free, route order) — `RecurringSchedule.assigneeUserId` + `WorkOrderAssignment` exist but no calendar-by-technician view (the `/calendar` page is property-events, not crew scheduling). |

## 4. MARKETING_AGENT

**What works:** correctly scoped — sales keys only (listing/lead/viewing/offer/handoff), no tenancy/finance/ops keys, `listingProjectionScope` gives agents listing-only visibility, handoff relationship rows preserve lead ownership. This kind is the **best served** — its narrow scope matches what was built.

**Weaknesses:**

| Severity | Gap |
|---|---|
| MED | **No commission tracking.** `Listing.commissionRate`/`commissionBasis` + `Offer.commissionAmount` + `PropertyDeal.commissionAmount` exist — good — but there's **no agent payout/statement**, so a marketing agent can't see what they've earned. `Handoff` has no fee-share field for splits between agents. **PARTIALLY ADDRESSED 2026-11-08** — `Listing.viewFee` (flat per-listing fee, per-unit vs whole-property via `unitId`) + `Listing.marketingFeePercent` (% of agreed rent on placement) added; still no settlement/payout tracking. |
| MED | No lead distribution rules — handoffs are manual offers; no round-robin/territory assignment for agencies with multiple agents. |
| LOW | Agent can't see *why* a handoff was declined (status only) — feedback loop missing. |
| LOW | Same dead help links / empty overview (X1, X4). |

---

## 5. Core product deep-dive — Property / Unit / Lease

Deeper review of the three core entities (`lib/domain/property.ts`, `unit.ts`, `lease.ts`, `monthly.ts`, `property-scope.ts`, scheduler). The authorization spine is genuinely solid — `propertyScopeWhere`'s four arms, child-scope-through-parent, `updateMany` keyed by the row's own org, serializable overlap checks, PII masking on occupant contact. **The weaknesses are lifecycle correctness, not security.**

### 5.1 Confirmed bugs (all org kinds)

| # | Bug | Impact |
|---|---|---|
| C1 | **SCHEDULED leases never activate.** `approveLease` sets `SCHEDULED` when `startsAt` is future, but no cron job flips SCHEDULED→ACTIVE (`SCHEDULED_JOBS` = generate-charges + lease-expiry only). Result: the lease never bills (charge gen only reads ACTIVE/ENDING), never occupies the unit in lease-truth, and sits forever unless manually edited. | Every org that backdates/future-dates a lease — i.e. normal operations. |
| C2 | **Occupancy inconsistency.** `occupancyMap`/`occupancyByProperty`/`occupantMap` count only ACTIVE/ENDING, but `OCCUPYING_STATUSES` (overlap check) includes SCHEDULED. A unit with a future lease shows **VACANT** (with "Add tenant" quick-tenancy CTA) even though lease creation would 409 on overlap. | Confusing UX + near-double-booking workflow. |
| C3 | **Archived properties keep billing.** `archive()` has no guard against active leases/units/charges, `propertyScopeWhere` doesn't exclude ARCHIVED, and `runGenerateCharges` iterates every scoped property with no status filter → tenants of an "archived" property keep getting charged. | Financial correctness bug. |
| C4 | **`billingFrequency` is accepted but ignored.** `Lease.billingFrequency`/`LeaseUnit.billingFrequency` accept WEEKLY/QUARTERLY/ANNUALLY/CUSTOM, but `generateMonthlyCharges` bills every ACTIVE/ENDING leaseUnit `monthlyRent` **every month**. A quarterly or annual tenant is over-billed ~4–12×. | Direct money bug. |
| C5 | **No proration.** A lease starting Jan 20 gets a full January rent charge; a lease terminating mid-month likewise. `generateMonthlyCharges` charges the full month for any overlap. | Overcharging tenants — disputes/refunds. |
| C6 | **Deposits never reach the ledger.** `depositMonths`/`depositAmount` are captured on lease/unit but zero references in `charge.ts`/`monthly.ts`/`charge-schedule.ts` — no DEPOSIT charge type usage, no held/refunded tracking. | Deposit disputes unmanageable (compounds §1 deposit gap). |
| C7 | **`closeLease` has no balance check.** Comment says "Balance check rides the charge domain (slice 4) — until then close is open" — slice 4 shipped long ago; the check was never added. Leases close with outstanding arrears and unresolved deposits. | Arrears written off silently. |
| C8 | **`updateLease` status bypass.** PATCH accepts `status` per `LEASE_TRANSITIONS` — `PENDING_APPROVAL → ACTIVE` directly skips `approveLease`, so **no e-sign document, no `signedAt`, no `recomputeUnitStatus`**. | Unsigned leases marked active; audit trail gap. |
| C9 | **`renewLease` edge cases.** (a) Only blocks CANCELLED/CLOSED — a DRAFT/PENDING lease can be "renewed", forcing the old row to ENDING/TERMINATED. (b) Renewing a **periodic tenancy** (`endsAt: null`) sets the old lease ENDING with `endsAt` still null → it occupies the unit forever alongside the renewal → permanent double-occupancy in lease truth. (c) Renewal copies rent/terms verbatim — no way to set the new rent at renewal time. | Data corruption in edge cases. |
| C10 | **Overlap check is boundary-inclusive.** `endsAt >= startsAt` on both sides means a lease ending the same day another starts counts as overlap → same-day move-out/move-in (standard practice) is rejected with 409. | Operational friction. |
| C11 | **No RESERVED/notice-given unit state.** Manual statuses are VACANT/MAINTENANCE/BLOCKED only; a unit with a lease in ENDING or listed for sale can't be marked "notice given"/reserved — the `RESERVED` enum exists but is unsettable. | Leasing pipeline gap. |
| C12 | **Termination doesn't settle.** `terminateLease` flips status and truncates `endsAt` but creates no final prorated charge, no deposit-deduction flow, no closing statement. | Every move-out needs manual finance cleanup. |

### 5.2 Per-org-type impact on the core product

- **LANDLORD:** C1–C7 hit directly — self-managers have no ops team to catch a lease that never activated or an archived property still billing. C5/C6 are tenant-dispute generators.
- **PROPERTY_MANAGEMENT:** C1–C4 multiplied across a portfolio — one un-activated scheduled lease per property silently stops rent; PMs can't trust the rent roll (`rent-roll` reads the same ACTIVE/ENDING truth). C8 is worse here: unsigned-lease activation bypasses the approval control PMs need for owner assets.
- **MAINTENANCE_COMPANY:** least affected on leases (MM roles hold no lease keys), but C3 matters — an MM org's *own* portfolio properties still bill while archived; and unit status correctness affects which units techs see as serviceable.
- **MARKETING_AGENT:** unaffected — no property/lease keys by design; listing/viewing flow is separate and sound.

### 5.3 Recommendations (core product)

**Immediate fixes (bugs, small diffs):**
1. Add a `lease-activation` cron job (or fold into lease-expiry): SCHEDULED + `startsAt <= today` → ACTIVE + `recomputeUnitStatus`.
2. Exclude `ARCHIVED` properties in `propertyScopeWhere` consumers that bill/list (or add `status != ARCHIVED` to scheduler + register defaults), and block `archive()` while ACTIVE leases or open charges exist.
3. Route all lease status changes through the lifecycle functions — remove `status` from `updateLease`'s accepted fields (or delegate to `approveLease`/`transitionLease`).
4. Honor `billingFrequency`: either implement period generation (weekly/quarterly/annual charge schedules per LeaseUnit) or reject non-MONTHLY at lease create until supported.
5. Make overlap boundaries exclusive (`endsAt > startsAt` style) to allow same-day handovers.
6. Add the promised balance check to `closeLease` (sum outstanding charges − approved credits; warn/block).
7. `renewLease`: restrict to ACTIVE/ENDING/SCHEDULED; carry an explicit `endsAt` decision for periodic tenancies (require `endsAt` on the old lease or auto-set noticeDate); accept rent/term overrides for the new lease.

**Short-term product gaps:**
8. Proration: charge `monthlyRent × occupiedDays/daysInMonth` for partial first/last months (or generate a proration charge + credit pair).
9. Deposit as first-class ledger flow: DEPOSIT charge type on approval, `Deposit` tracking (held/deducted/refunded), surfaced on lease close checklist.
10. RESERVED/NOTICE_GIVEN unit status + "notice given" action on ENDING leases.
11. Move-out settlement flow: final account statement (rent proration + deposit deductions + outstanding charges) before CLOSED.
12. **Expense API + UI slice** (R1) — `PropertyExpense` is dead schema today; nothing can record money-out.
13. **Reporting pack R2–R5** (§6.3): property P&L, owner statements, tenant ledger statement, arrears drilldown — the "money visibility" layer.

---

## 6. Reporting & money visibility — property → landlord → tenant

The user's core ask: reports must let the org **see the money at every level** — per property, per landlord/owner, per tenant. Current state audited:

### 6.1 What exists today

| Surface | Covers | Gaps |
|---|---|---|
| `/reports` (Phase 5) | Org-wide aggregates: occupancy, dues aging buckets, month payments, open tickets, live listings + CSV | Aggregate-only by design (no names/PII); no money-in-vs-out, no per-property or per-party breakdown |
| Property → **Report tab** | Per-property monthly billed-vs-paid (rent + utilities) + "Generate month" | **Income only — expenses never appear, so no NOI/P&L** |
| Rent roll (`/api/properties/[id]/rent-roll`) | Per-unit occupancy, rent, open/overdue balance, rolled state | Read-only snapshot; no export, no historical trend |
| `/api/ledger/monthly` + unit bills/charges cards | Per-unit monthly billed/paid | Same — income side only |
| Finances tabs | Dues, Charges, Payments, Receipts, Adjustments | **No Expenses tab — see 6.2** |
| Tenant → Payments tab + portal statement | Per-tenant payments split rent/utilities, receipts, portal-facing statement | Org-side has payments but **no printable tenant ledger/statement, no arrears letter, no payment-plan view** |
| Landlord/Owner | **Nothing** | No owner rollup, no statement, no remittance — the single biggest reporting hole for a PM company |

### 6.2 ~~Blocking defect: expenses are unreachable~~ — **RESOLVED 2026-11-08**

`PropertyExpense` had no API routes and no UI. **Now built (zero schema change):**

- **Domain** `lib/domain/expense.ts` — list (property-scoped via `propertyScopeWhere`, SUBMITTED-first ordering, property/status/category/q filters) · create (SUBMITTED, `expense.create`) · update (SUBMITTED-only edits, `expense.update`) · approve/reject (`expense.approve`, stamps `approvedByUserId`/`decidedAt`) · pay (APPROVED→PAID, stamps `paidAt`). All mutations org-keyed `updateMany` + audit-logged; out-of-scope → 404.
- **API** `/api/expenses` (GET/POST) + `/api/expenses/[id]` (PATCH) + `/approve` `/reject` `/pay` — permission keys `expense.list/create/update/approve`.
- **UI** Finances → **Expenses** tab: register with property/status filters, CSV export, approval queue (Approve/Reject for `expense.approve`), "Mark paid" for `expense.update`, `ExpenseDialog` create form (property→unit cascade, category/vendor/amount/date).

Remaining for R2+: expenses don't yet appear in the property Report tab or any P&L — the data is now reachable, the report surfaces are next.

### 6.3 Recommended report catalog (build order)

| Priority | Report | Audience | Data already available? |
|---|---|---|---|
| ~~R1~~ | ~~Expense capture + Expense report~~ **DONE 2026-11-08** — API + domain + Finances Expenses tab + CSV; expense *report* views (by category/vendor/month) still thin — CSV covers the drilldown for now |
| R2 | **Property P&L (monthly)** — billed / collected / arrears / approved+paid expenses by category → NOI per property, per month, CSV export | PM, landlord | Yes once R1 lands; `property-report-tab` is the natural home |
| ~~R3~~ | ~~Owner/Landlord statement~~ **FIRST SLICE DONE 2026-11-08** — `owner-statement.ts` + `/api/statements/owners` + `/reports/owner-statements` (per owner party: collections split rent/other, expenses, fee computed from `feeBasis`, net remittance; strata `sharePercent`/unit attribution; CSV). Remaining: persisted period-close, payout tracking, owner delivery | PM → owner | Shipped as derived projection |
| R4 | **Tenant ledger statement** — org-side printable statement (charges, allocations, payments, balance, aging) mirroring the portal statement; arrears letter export | Landlord, PM, cashier | Ledger queries exist (`dues.ts`, charge/payment domains); mostly assembly work |
| R5 | **Arrears/collections report** — tenant × property × aging bucket drilldown with CSV (extends `/reports` dues buckets which are currently aggregate-only) | Collections, PM | `tenantDues` buckets exist; needs per-party projection + export |
| R6 | **Maintenance cost report** — work-order `finalCost` + expenses per property/category, trend | PM, MM | Work orders + (future) expense links exist |
| R7 | **Scheduled delivery** — monthly owner statements + P&L emailed/downloadable per period-close | PM | Needs R2+R3 first; email package exists (`@workspace/email`) |

**Design rule to keep:** reports are projections over the ledger — never stored balances (matches the "balance is DERIVED" schema rule). Each report = one scoped query service in `lib/domain/` + one `apiRoute` + a tab/page, same pattern as `rent-roll.ts`/`reports.ts`.

---

## 7. Prioritized gap backlog

**P0 — product cannot fulfill its core promise without these:**
0. **Core lifecycle bugs C1–C8** (§5.1): SCHEDULED→ACTIVE activation, archived-property billing, billingFrequency honored or rejected, close-balance check, status-change bypass, renewal edge cases — these are correctness bugs in the flagship flow, fix before new features.
1. ~~Owner statements + management-fee fields on `PropertyManagementAgreement`~~ **DONE 2026-11-08** (derived statement + fee computation + `OwnerPayout` remittance tracking; period-close snapshots/auto-billing/owner delivery remain)
2. Client invoicing / rate card / job costing for MM orgs (MM)
3. `MeterReading` model → consumption-based WATER/ELECTRICITY charges (all landlord/PM)
4. Deposit lifecycle model (landlord/PM)

**P1 — operations credibility:**
5. Vendor/contractor directory + work-order vendor link + parts/materials lines
6. ~~`RecurringSchedule` → cron job~~ **DONE 2026-11-08** (`due-schedules` job, daily)
7. Asset register + checklist-based inspections + SLA/dueAt on tickets
8. Quote → client-approval → work-order flow for MM
9. Owner portal (statements, expense approvals)

**P2 — polish & dead ends:**
10. Remove/build help pages, delete `/properties/[id]` orphan, ~~fix or remove waste widget~~ (widget replaced 2026-11-08)
11. Real Overview dashboard (occupancy, arrears, open tickets, expiring leases)
12. Rent escalation on `ChargeSchedule`; insurance/rates expiry → calendar
13. Arrears aging + per-property cost reports; agent commission statements
14. Outbound tenant comms (WhatsApp/SMS payment reminders, status updates)

---

*Cross-references: role matrices in `packages/database/src/seed/org-kind-templates.ts` · scope rules in `apps/web/lib/domain/property-scope.ts` · domain design rationale in `property.md`, `research-property-1..4.md`.*
