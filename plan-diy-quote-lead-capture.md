# Plan — DIY quote order (DB first) + formatted WhatsApp + shop Maps link

**Status:** built (2026-12-04 — typecheck ✓, lint 0 errors; Maps env keys still need operator values; not committed) · **App:** `apps/diy` · **Brand:** Abilahome Electronics  
**Date:** 2026-12-03 (rev. 2 — operator corrections)  
**Depends on:** quote basket (`lib/quote-basket.ts`), Prisma DIY models, admin panel, WhatsApp env  
**Out of scope:** cart/checkout/payment, fake addresses, Merchant Center

---

## 1. Problem

Today:

```text
Add to Quote → /quote → Request Quote on WhatsApp → wa.me opens immediately
```

Message is thin (no customer details, no line totals / grand total). **Nothing is stored** for backend follow-up. No shop Maps link on shopping surfaces.

### Operator rules (locked)

| # | Rule |
| --- | --- |
| R1 | **Save the quote order to our DB first.** Backend can list and follow up. |
| R2 | **WhatsApp opens only after the DB save succeeds.** |
| R3 | WhatsApp body = **well-formatted product list**: name, **qty**, **line amount**, **totals** (subtotal, VAT, total), plus **customer address** (and name/phone). |
| R4 | Shop = **Google Maps link(s) only** (open in new tab). No invented street NAP/hours. |

---

## 2. Goals (acceptance)

| # | Goal | Done when |
| --- | --- | --- |
| G1 | Required lead before submit | **Name, address, phone** required; empty submit blocked |
| G2 | **DB order before WhatsApp** | `POST` creates row; **only then** `wa.me` opens. API failure → **no** WhatsApp, show error + retry |
| G3 | Formatted WhatsApp message | Includes customer block + per-line qty/amount + **Subtotal / VAT / Total** + reference |
| G4 | Backend can follow up | Admin list of quote orders with status (new → …); detail shows items + contact |
| G5 | Shop Maps | One or more **Maps URLs** on product/quote/contact; hidden if not configured |
| G6 | Quote-first copy | Still *Request Quote* / *Add to Quote* — never Cart/Checkout/Pay |

---

## 3. Target UX flow

```text
Browse / product / project
  → Add to Quote
  → /quote  (items, qty controls, totals preview)
  → [Request Quote on WhatsApp]
       → Lead panel (name*, address*, phone*, optional notes)
       → [Save & Continue]
            1) POST /api/quote-orders
            2) On 2xx → open wa.me with formatted message (include ref)
            3) On error → stay on page, show message, allow retry
            4) On success → clear basket (and optionally lead); show “Order saved” confirmation
  → Human quotation (staff follow up from admin)
```

**Generic chats** (footer, announcement, “Ask on WhatsApp” with empty basket): keep `getWhatsAppBaseLink()` — **no** order row, **no** lead form.

---

## 4. Data model (Prisma)

New model in `packages/tijwa-db/prisma/schema.prisma` (Diy* boundary only):

```prisma
model DiyQuoteOrder {
  id             String    @id @default(uuid()) @db.Uuid
  reference      String    @unique                 // e.g. Q-8F3K2A — shown in WhatsApp + admin
  name           String
  address        String    @db.Text
  phone          String
  notes          String?   @db.Text
  status         String    @default("NEW")         // NEW | CONTACTED | QUOTED | CONVERTED | CLOSED
  items          Json                            // line snapshot (see below)
  itemCount      Int                               // distinct lines
  unitCount      Int                               // sum of quantities
  subtotalCents  Int
  taxCents       Int
  totalCents     Int
  whatsappOpened Boolean   @default(true)          // set true after client reports open / always true on create
  source         String?                          // "quote_page"
  createdAt      DateTime  @default(now()) @map("created_at")
  updatedAt      DateTime  @updatedAt @map("updated_at")

  @@map("diy_quote_orders")
  @@index([status])
  @@index([createdAt])
  @@index([phone])
}
```

**`items` JSON line shape** (authoritative):

```ts
type DiyQuoteOrderItem = {
  productId: string        // DiyProduct.id
  name: string
  slug: string
  categorySlug: string
  quantity: number
  unit: string | null
  unitPriceCents: number | null  // null = unpriced
  lineTotalCents: number | null  // unitPrice * qty or null
  sourceProject: string | null
}
```

**Money rules**

- Prices always **cents**; VAT `VAT_RATE = 0.16` applied on priced subtotal only (same as current UI).
- Unpriced lines: `unitPriceCents` / `lineTotalCents` = `null`; excluded from totals; message notes “priced in quotation”.
- **Server recomputes** line prices from `DiyProduct.priceCents` by `productId` where the product exists and is active; client prices are display-only. Unknown/inactive product id → reject line or whole request (prefer **reject with 400** listing bad ids).

**Migration:** `pnpm --filter @workspace/tijwa-db db:push` (or migrate workflow if repo uses it — inspect before running). Validate: `npx prisma validate`.

---

## 5. API

### `POST /api/quote-orders` (public)

| | |
| --- | --- |
| Path | `apps/diy/app/api/quote-orders/route.ts` |
| Auth | **None** (public storefront). Not `apiRoute`/`requireAuth` (those are org-permission helpers in `apps/web`). DIY has no `lib/api-route.ts` — use a plain Route Handler + explicit validation. |
| Body | `{ name, address, phone, notes?, items: [{ productId, quantity, sourceProject? }] }` |
| Validate | name/address/phone non-empty trim; phone ≥ 9 digits after strip; items 1–100; quantity 1–9999; zod or hand-rolled like existing DIY validators |
| Persist | Build lines server-side; compute totals; `reference = "Q-" + 6 url-safe chars` (unique retry) |
| Response | `{ success: true, order: { id, reference, …totals }, whatsappUrl }` — **or** build message server-side and return `whatsappUrl` so client only opens it |
| Errors | 400 validation · 429 optional light throttle · 500 without leaking stack |

**Recommendation:** return **`whatsappUrl`** from the server (message built with stored order) so the client cannot open WhatsApp with an unsaved/mismatched payload.

### Admin follow-up (same PR as API if small)

| Path | Behavior |
| --- | --- |
| `app/admin/(panel)/quote-orders/page.tsx` | List: ref, name, phone, total, status, createdAt (newest first) |
| `app/admin/(panel)/quote-orders/[id]/page.tsx` | Detail: contact, address, line items, totals, status control |
| `app/admin/(panel)/quote-orders/actions.ts` | Server actions behind existing `requireAdmin()` — update `status` only (or notes) |
| `admin-nav.tsx` | Add **Quote orders** link |

No org multi-tenancy on DIY public orders (standalone storefront). Guard = **admin session only**.

Optional later: `GET /api/quote-orders` for external ops — not required if admin panel exists.

---

## 6. WhatsApp message format (after save)

Built server-side from the **stored** order (encode once for `?text=`):

```text
Hello Abilahome Electronics,

Please quote the following (Ref: Q-8F3K2A):

Customer
Name: Amina Wanjiku
Address: Kilimani, Nairobi
Phone: +254 712 345 678

Products
1. HC-SR04 Ultrasonic Sensor
   Qty: 3 (pack of 10) × KSh 450 = KSh 1,350
2. 10kΩ Resistor (pack of 100)
   Qty: 2 × KSh 120 = KSh 240
3. Breadboard 830pt
   Qty: 1 — price on quotation

Subtotal: KSh 1,590
VAT (16%): KSh 254
Total (indicative): KSh 1,844

Notes: Pickup preferred on Saturday.

Please confirm availability, final pricing, and next steps.
Thank you.
```

Rules:

- Lines use `formatKsh` for money; qty always visible; line total when priced.
- Include **reference** so staff can match DB row ↔ chat.
- No database UUIDs, no internal admin fields.
- Generic base WhatsApp (no basket) does **not** use this template.

---

## 7. Client changes

### 7.1 `quote-client.tsx` (main)

1. Show totals as today (subtotal / VAT / total / unpriced note).
2. CTA opens **lead form** (inline card or Dialog) if not already open.
3. Submit handler:
   - validate → `POST /api/quote-orders` with **productIds + quantities** (from basket `id` = product id).
   - loading state on button; disable double-submit.
   - success → `window.open(res.whatsappUrl, "_blank", "noopener,noreferrer")` (or navigate `href`); `clearQuoteBasket()`; success banner with **ref**.
   - failure → error text; **do not** clear basket; **do not** open WhatsApp.
7. Client totals remain display-only; server is source of truth for saved totals.

### 7.2 Basket helpers (`lib/quote-basket.ts`)

- Keep basket + base link helpers.
- Deprecate/stop using `getWhatsAppLink(items)` for the quote CTA (server returns URL).
- Keep `generateWhatsAppMessage` only if still used elsewhere; prefer single formatter in server lib `lib/quote-order-message.ts` (server) to avoid drift — or shared pure function used by route only.

### 7.3 Shop Maps

```ts
// apps/diy/lib/shop-locations.ts
export type ShopMapsLink = {
  id: string
  label: string      // e.g. "Main shop"
  mapsUrl: string    // https://maps.google.com/… or goo.gl/maps
}
export const SHOP_MAPS: ShopMapsLink[] = [] // operator fills
```

- Empty array → **render nothing** (no broken UI, no fake pin).
- UI: card/button **“Open in Google Maps”** → `target="_blank" rel="noopener noreferrer"`.
- Surfaces: product detail, `/quote`, contact page (optional footer).
- Config only until real links provided — **do not invent**.

### 7.4 Product detail CTA area

Keep “Review Your Quote” + generic “Ask on WhatsApp”. Add Maps block when configured (not a full NAP card).

---

## 8. Files to touch

| Path | Action |
| --- | --- |
| `packages/tijwa-db/prisma/schema.prisma` | Add `DiyQuoteOrder` |
| `apps/diy/app/api/quote-orders/route.ts` | **New** public POST |
| `apps/diy/lib/quote-order.ts` (or under `lib/`) | **New** validate + build lines/totals + reference + message |
| `apps/diy/lib/quote-basket.ts` | CTA stops using client-only WhatsApp link |
| `apps/diy/lib/shop-locations.ts` | **New** Maps links |
| `apps/diy/components/quote-lead-form.tsx` | **New** form UI |
| `apps/diy/components/shop-maps.tsx` | **New** Maps CTA (hidden if empty) |
| `apps/diy/app/(site)/quote/quote-client.tsx` | Lead → save → open WhatsApp |
| `apps/diy/app/(site)/products/[category]/[slug]/product-client.tsx` | Maps strip |
| `apps/diy/app/(site)/contact/page.tsx` | Maps section |
| `apps/diy/app/admin/(panel)/quote-orders/**` | **New** list/detail/status |
| `apps/diy/app/admin/(panel)/admin-nav.tsx` | Nav entry |
| `apps/diy/SCHEMA.md` §7 | Replace “no server model” with DiyQuoteOrder + flow |
| `apps/diy/AGENTS.md` §10/§17 | Allow quote **order** persistence (operator override of “no server quote DB”) |
| `apps/diy/PROJECT.md` | Quote journey includes save-then-WhatsApp |
| `STATUS.md` | Snapshot + doc map when built |

UI: `@workspace/ui` only (Button, Input, Card, Dialog, Badge…).

---

## 9. Security & abuse (public POST)

- Strict input bounds (length caps: name 120, address 500, phone 32, notes 1000).
- Strip/trim; reject HTML if not needed (plain text fields).
- Optional: simple rate limit per IP (in-memory) — soft; document as best-effort.
- No secrets in response; never trust client money fields for persistence.
- Admin routes: existing `requireAdmin()` only.
- Do not log full phone/address to client errors.

---

## 10. Verification

```bash
npx prisma validate --schema packages/tijwa-db/prisma/schema.prisma
pnpm --filter @workspace/tijwa-db db:push
pnpm --filter "./apps/diy" typecheck
pnpm --filter "./apps/diy" lint
```

Manual:

1. Add 2 priced + 1 unpriced product → `/quote` → CTA requires name/address/phone.
2. Submit → row in DB (`DiyQuoteOrder`) **before** WhatsApp tab opens; ref matches message.
3. WhatsApp text: customer block, each line qty + amount, Subtotal/VAT/Total, ref.
4. Kill API / force 400 → **no** WhatsApp, basket kept, error visible.
5. Success → basket cleared; admin list shows order **NEW**; can change status.
6. `SHOP_MAPS = []` → no Maps UI; after real URL → opens Maps in new tab.
7. Footer/announcement generic WhatsApp still works with **no** new DB row.
8. Grep: no `Add to Cart` / `Checkout` / `Pay` in new UI.

---

## 11. Build order

1. Operator: **Google Maps URL(s)** for shop (label + link).  
2. Prisma `DiyQuoteOrder` + validate + `db:push`.  
3. Server: `POST /api/quote-orders` + message builder + totals from DB products.  
4. `/quote` lead form → save → open returned `whatsappUrl`.  
5. Admin quote-orders list/detail/status.  
6. Maps strip on product/quote/contact (skip if no URLs).  
7. Update SCHEMA / AGENTS / PROJECT / STATUS · typecheck + lint.

---

## 12. Explicit non-goals

- Online payment, shipping calculator, inventory decrements  
- Fake map pins, fake hours, fake street addresses  
- Replacing WhatsApp with email-only  
- Storing orders only in localStorage (rejected)  
- Opening WhatsApp **before** DB success (rejected)

---

## 13. Decision log

| Date | Decision |
| --- | --- |
| 2026-12-03 | Original draft: localStorage-only lead — **superseded**. |
| 2026-12-03 | **rev.2 operator:** (1) formatted WhatsApp (qty, amounts, totals, address); (2) **save order in DB** for backend follow-up; (3) shop = **Maps link only**; (4) **DB save then WhatsApp**. Plan rewritten; build not started. |
| _pending_ | Google Maps URL(s). |
| _pending_ | Status workflow values beyond NEW/CONTACTED/QUOTED/CONVERTED/CLOSED — refine with operator if needed. |
| _pending_ | Confirm `db:push` vs formal migrate for this schema change (inspect package scripts at build time). |
