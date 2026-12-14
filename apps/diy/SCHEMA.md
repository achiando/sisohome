# SCHEMA.md — Abilahome Electronics (DIY)

Schema and data-design reference for `apps/diy`.

**Read order:** root `AGENTS.md` → DIY `AGENTS.md` → **this file** → `PROJECT.md` → Prisma schema → seed sources.

This document describes **what exists today** (as of 2026-12-06), not aspirational models. When this file and AGENTS disagree on implementation detail, inspect `packages/tijwa-db/prisma/schema.prisma` and seed sources; AGENTS still wins on product rules.

---

## 1. Brand & product boundary

| | |
| --- | --- |
| App package | `diy` (`apps/diy`) |
| Brand | **Abilahome Electronics** (must stay Abilahome — not ABILA, not TijwaWelders) |
| What it is | Product discovery + education + projects + shop (cart → WhatsApp order, human confirmation) |
| What it is **not** | Online payment checkout, card payments, inventory, CRM (orders exist only as `DiyQuoteOrder` records confirmed on WhatsApp) |

Customer journey:

```text
Discover → Understand → Add to Cart → Review → Order on WhatsApp → Human Confirmation
```

DB access boundary: DIY uses `@workspace/tijwa-db` only (`packages/tijwa-db`). Do not touch `@workspace/database` (web/property tenancy).

---

## 2. Prisma models (actual)

Source: `packages/tijwa-db/prisma/schema.prisma` (DIY block after the welding catalog).

```text
Admin  (shared with other apps — session only for DIY admin panel)
DiyCategory  1 ─── *  DiyProduct  * ─── 1  DiyProjectProduct  1 ─── *  DiyProject
DiyQuoteOrder  1 ─── *  DiyConsent  (consent proof; also standalone COOKIE_BANNER rows)
DiySettings  (single row, id = "default")
DiyCourierPartner  (active partners offered on delivery quotes / dispatch)
```

### 2.1 `DiyCategory` → `diy_categories`

| Field | Type | Notes |
| --- | --- | --- |
| `id` | UUID PK | |
| `name` | string | Display name |
| `slug` | string unique | URL segment, kebab-case |
| `description` | string? | |
| `sortOrder` | int | Default 0 |
| `isActive` | bool | Soft hide; seed `--prune` deactivates |
| `createdAt` / `updatedAt` | DateTime | |

Indexes: `slug`, `sortOrder`, `isActive`.

### 2.2 `DiyProduct` → `diy_products`

| Field | Type | Notes |
| --- | --- | --- |
| `id` | UUID PK | |
| `categoryId` | UUID FK → DiyCategory | `onDelete: Cascade` |
| `name` | string | Packs include `(Pack of N)` in the name |
| `slug` | string unique | kebab-case; seed validates pattern |
| `shortDesc` | string | Card / list blurb |
| `description` | text? | Long copy = short + use-case prose |
| `unit` | string? | Seed: `Each`, `Pack of N`, `Kit`, `Set`, `Pair`, `Roll` |
| `specifications` | **Json?** | Array of `{ label, material?, pieces? }` |
| `priceCents` | int | **KSh cents only** — never float KSh |
| `images` | **Json?** | Array of `{ url, alt }` |
| `isActive` | bool | |
| `isFeatured` | bool | Homepage / featured rails |
| `sortOrder` | int | |
| `seoTitle` / `seoDesc` | string? | |
| `oftenBoughtWith` | **string[]** | Product ids for "Often bought with" (admin picks, ahead of quote-history co-occurrence via `getOftenBoughtWith`) |
| `stockQty` | int? | **Optional stock, not an inventory system.** `null` = not tracked (never invent stock); `0` = out of stock; low-stock UI uses `≤ 5` |
| timestamps | DateTime | |

Indexes: `slug`, `categoryId`, `isActive`, `isFeatured`, `sortOrder`.

**There is no separate `DiyProductImage` model.** Images live on the product (and project) as Json. AGENTS §10’s “expected concepts” list is directional; do not invent image tables without a requirement.

**Unified product model:** one `DiyProduct` for resistors, sensors, kits, tools, etc. Specs stay flexible Json — never per-technical-column models or hundreds of nullable columns (AGENTS §12–13).

### 2.3 `DiyProject` → `diy_projects`

| Field | Type | Notes |
| --- | --- | --- |
| `id` | UUID PK | |
| `title` | string | |
| `slug` | string unique | |
| `category` | string? | **Free-text label**, not FK — e.g. `Electronics Projects`, `Robotics Projects`, `Beginner Projects`, `IoT Projects` |
| `shortDesc` / `description` | string? / text? | |
| `steps` | **Json?** | Array of `{ title, body }`; seed requires ≥ 3 steps |
| `images` | **Json?** | `{ url, alt }[]` — seed uses hero product image |
| `isActive` / `isFeatured` / `sortOrder` | | |
| `seoTitle` / `seoDesc` | string? | |
| timestamps | DateTime | |

Indexes: `slug`, `category`, `isActive`, `isFeatured`, `sortOrder`.

### 2.4 `DiyProjectProduct` → `diy_project_products`

Join row: project ↔ product BOM (bill of materials).

| Field | Type | Notes |
| --- | --- | --- |
| `id` | UUID PK | |
| `projectId` / `productId` | UUID FKs | `onDelete: Cascade` both ways |
| `quantity` | int default 1 | |
| `isRequired` | bool default true | Required vs optional parts |
| `sortOrder` | int | |

Constraints: `@@unique([projectId, productId])`.

Seed rebuilds links with `deleteMany: {}` + `create` on every project upsert.

### 2.5 `Admin` (shared)

`Admin` is not DIY-only (used by other apps’ admin surfaces). DIY uses:

- Cookie session `tijwa_admin_session` (HMAC-signed, `SESSION_SECRET`, 7-day TTL)
- `requireAdmin()` → loads admin by `session.adminId`, requires `isActive`
- Passwords hashed via `@workspace/tijwa-db` password helper (not DIY-local)

Do not add DIY-specific columns to `Admin`.

### 2.6 `DiyConsent` → `diy_consents`

Consent proof for Kenya DPA 2019 (s.29 notice / s.32 provable consent). Created **atomically** with the parent record — never after a successful save.

| Field | Type | Notes |
| --- | --- | --- |
| `id` | UUID PK | |
| `visitorId` | string | Anonymous id from cookie `tijwa_diy_visitor` (12 months) |
| `type` | `DiyConsentType` | `COOKIE_BANNER` \| `QUOTE_LEAD` |
| `policyVersion` | string | From `lib/consent-versions.ts` — bump re-prompts banner |
| `decision` | Json | e.g. `{ essential, preferences, analytics }` or `{ granted: true }` |
| `quoteOrderId` | UUID? FK → DiyQuoteOrder Cascade | Set for `QUOTE_LEAD` |
| `ipAddress` / `userAgent` | string? | From `x-forwarded-for` / `User-Agent` at submit |
| `createdAt` | DateTime | |

Indexes: `visitorId`, `type+createdAt`, `quoteOrderId`, `createdAt`.

| | |
| --- | --- |
| Cookie banner API | `POST /api/consent` — records `COOKIE_BANNER`, sets `tijwa_diy_visitor` |
| Quote lead | `POST /api/quote-orders` creates order + `QUOTE_LEAD` row in one transaction; missing `consent: true` → 400 |
| Banner UI | `components/cookie-consent.tsx` — localStorage fast path `tijwa_diy_cookie_consent`; reopen via event `tijwa:diy-cookie-settings` |
| Data rights | `POST /api/data-request` (download/delete quote orders + consents; per-IP throttle) → UI `/data` (noindex) |

### 2.7 `DiySettings` → `diy_settings`

Single-row shop configuration (`id` defaults to `"default"`; always `upsert`).

| Field | Type | Notes |
| --- | --- | --- |
| `id` | string PK | Always `"default"` |
| `shopAddress` | text? | Physical shop address for quotes / footer |
| `openingHours` | string? | Free-text hours |
| `whatsappQuotes` | string? | Optional quotes WhatsApp number (digits); blank → site env default |
| `paymentMethods` | text? | Free-text payment methods copy |
| `updatedAt` | DateTime | |

Edited via `/admin/settings` → `settings/actions.ts` `updateSettings`.

### 2.8 `DiyCourierPartner` → `diy_courier_partners`

Courier names used when dispatching orders (and as the catalogue of delivery partners).

| Field | Type | Notes |
| --- | --- | --- |
| `id` | UUID PK | |
| `name` | string | Unique case-insensitive (enforced in action) |
| `isActive` | bool | Inactive partners stay on historical orders but are not offered |
| `sortOrder` | int | Default 0 |
| `createdAt` / `updatedAt` | DateTime | |

Indexes: `isActive+sortOrder`. CRUD under `/admin/settings`; order dispatch stores the chosen name as `DiyQuoteOrder.courierPartner` (plain string — no FK).

---

## 3. Money & VAT

- **Storage:** `priceCents: Int` only. Seed writes `Math.round(product.price * 100)` from KSh floats in seed data.
- **Display:** `formatKsh(cents)` in `apps/diy/lib/money.ts` → `KSh …` (`en-KE` locale).
- **VAT:** `VAT_RATE = 0.16` (16%) exported from the same module — apply only where product/UI requires it; cart/order WhatsApp copy is the main consumer today.
- **JSON-LD offers:** `productJsonLd` converts cents → `price` string with `priceCurrency: "KES"`.

Never store prices as decimal KSh in the DB.

---

## 4. JSON shapes (authoritative parse helpers)

| Column | Shape | Parser |
| --- | --- | --- |
| `DiyProduct.specifications` | `{ label: string; material?: string; pieces?: number }[]` | `lib/specifications.ts` → `parseSpecifications` |
| `DiyProduct.images` | `{ url: string; alt?: string }[]` | `lib/product-input.ts` → `parseProductImages` |
| `DiyProject.steps` | `{ title: string; body: string }[]` | `lib/projects.ts` → `parseProjectSteps` |
| `DiyProject.images` | `{ url: string; alt?: string }[]` | `lib/project-images.ts` → `parseProjectImages` |

When writing admin forms, always go through these parsers — never assume raw Json.

---

## 5. Seed pipeline

| Piece | Path | Role |
| --- | --- | --- |
| Data + engine | `packages/tijwa-db/src/seed-diy-data.ts` | Types, categories, generated product rows, projects |
| Runner | `packages/tijwa-db/src/seed-diy.ts` | Validate / seed / images / prune |
| Image credits | `apps/diy/public/seed/credits.json` | Source URLs + authors (Wikimedia Commons etc.) |
| Placeholder images | `apps/diy/scripts/generate-seed-images.py` | Watermarked placeholders under `apps/diy/public/seed/` |
| Package script | `pnpm --filter @workspace/tijwa-db db:seed:diy` | |

### Seed types (`DiySeed*`)

```text
DiySeedCategory  { name, slug, description, sortOrder }
DiySeedProduct   { categorySlug, name, slug, shortDesc, description, unit, price /* KSh */,
                   specifications, images, isFeatured, sortOrder, seoTitle, seoDesc }
DiySeedProject   { title, slug, category, shortDesc, description, steps, images,
                   isFeatured, sortOrder, seoTitle, seoDesc,
                   products: [{ productSlug, quantity, isRequired }] }
```

Products are built from compact `Row` tuples via generator helpers (`r()`, pack series, colour maps). Projects use the `project()` helper. `seoTitle` holds the descriptive title only — the brand suffix comes from the `(site)` layout title template (`%s | Abilahome Electronics`); do not bake the brand into `seoTitle`.

### Commands

```bash
pnpm --filter @workspace/tijwa-db db:seed:diy -- --validate   # data only, no DB/network
pnpm --filter @workspace/tijwa-db db:seed:diy                 # upsert into DATABASE_URL
pnpm --filter @workspace/tijwa-db db:seed:diy -- --prune      # + deactivate slugs not in seed
pnpm --filter @workspace/tijwa-db db:seed:diy -- --images     # fetch missing Commons images then seed
pnpm --filter @workspace/tijwa-db db:seed:diy -- --images-only
pnpm --filter @workspace/tijwa-db db:seed:diy -- --images --force
```

Env: loads `packages/tijwa-db/.env` then `apps/diy/.env`. Image dir: `apps/diy/public/seed/`.

### Validation rules (must pass `--validate`)

- Unique category/product/project slugs
- Product `categorySlug` exists; slug `^[a-z0-9]+(-[a-z0-9]+)*$`
- Price finite ≥ 0; name/shortDesc/description present; ≥ 1 specification
- `Pack of N` ⇒ spec `Pack size` pieces === N and name contains `(Pack of N)`
- Every product has `diyImageQueries[slug]`
- Project: ≥ 1 product link, ≥ 1 required, ≥ 3 steps, known unique product slugs

### Live catalog (validated 2026-12-03)

| | Seed count |
| --- | --- |
| Categories | **12** |
| Products | **835** (450 sold as packs) |
| Projects | **32** (16 Electronics / 7 Robotics / 5 Beginner / 4 IoT) |
| Project links | rebuilt per project upsert |

**Category slugs (order):**

1. `starter-kits` — Starter Kits & Bundles  
2. `electronics-components` — Electronics Components  
3. `semiconductors` — Semiconductors & ICs  
4. `switches-connectors` — Switches & Connectors  
5. `sensors` — Sensors  
6. `modules-boards` — Modules & Boards  
7. `wireless-iot` — Wireless & IoT  
8. `prototyping` — Prototyping  
9. `electrical` — Electrical & Power  
10. `tools-workshop` — Tools & Workshop  
11. `enclosures-hardware` — Enclosures & Hardware  
12. `robotics-automation` — Robotics & Automation  

**Featured products (seed `featured` set):** Uno R3, ESP32 DevKit V1, HC-SR04, 1-ch relay, 830-pt breadboard, DMM, resistor kit, LED kit, SG90, 60W iron, 2WD chassis, jumper wires, student/Arduino/ESP32/sensor starter kits.

**Resolved:** live DB `seoTitle` values no longer say `TijwaWelders DIY` (fixed in-place, no re-seed needed). `seoTitle` also no longer carries a brand suffix — the `(site)` layout template appends `| Abilahome Electronics`, and seed sources (`seed-diy-data.ts`, `convert-scraped.ts`) write descriptive titles only.

---

## 6. App data access layer (`apps/diy/lib`)

| Module | Responsibility |
| --- | --- |
| `db.ts` | Re-export `prisma` from `@workspace/tijwa-db` |
| `products.ts` | Category/product queries, search (`tokenizeQuery`) |
| `projects.ts` | Project list/detail, BOM, related, reverse product→project |
| `search.ts` | Token variants (`kohm` ↔ `kΩ`, `ohm` ↔ `Ω`, …) |
| `money.ts` | `formatKsh`, `VAT_RATE` |
| `seo.ts` | `siteMeta()` → **Abilahome Electronics**, absolute URLs, JSON-LD |
| `quote-basket.ts` | Client-only basket (below) |
| `quote-order.ts` | Lead/item validation, server totals, WhatsApp message (re-exports shared + status) |
| `quote-order-shared.ts` | `QuoteFor` (`individual`\|`company`\|`institution`), `isOrgQuoteFor`, details validation, `detailsBlock` |
| `quote-order-status.ts` | `QUOTE_ORDER_STATUSES`, labels, `quoteStatusLabel`, `isQuoteOrderStatus` |
| `phone.ts` | Admin customer grouping: `normalizePhone`, `phoneMatches`, `whatsappDigits` |
| `shop-maps.ts` | Env-driven Google Maps link(s) for shopping surfaces |
| `contact.ts` | WhatsApp number display/tel helpers from env |
| `session.ts` / `admin.ts` | Admin cookie session + `requireAdmin` |
| `validate.ts` / `product-input.ts` | Admin form sanitize/slug/images |
| `specifications.ts` / `project-images.ts` | Json parsers |
| `consent-versions.ts` | `COOKIE_POLICY_VERSION` / `PRIVACY_POLICY_VERSION` / `TERMS_VERSION` (bump → re-prompt) |
| `company.ts` | `COMPANY_NAME` (default Abilahome Electronics), `COMPANY_ADDRESS`/`PHONE`/`EMAIL` env with `[REGISTERED ADDRESS]`/`[PHONE]` placeholders, optional `COMPANY_KRA_PIN` (omit line when unset) — never fabricate |
| `payment-modes.ts` | Client-safe `PAYMENT_MODES` for recording admin payment mode |
| `order-documents.ts` | Server builders for quotation / tax invoice / receipt / delivery note (company header, totals, callouts, packing + unpaid warnings) |
| `visitor.ts` | Anonymous visitor cookie `tijwa_diy_visitor` (12mo, httpOnly) |
| `legal-content.ts` | Terms / privacy / cookies page content (server) |

Public site queries filter `isActive: true`. Admin CRUD uses server actions under `app/admin/(panel)/…/actions.ts`.

---

## 7. Cart + order records (DiyQuoteOrder)

Cart is browser-only until submit; each submitted order is **saved as a `DiyQuoteOrder` row first**, then WhatsApp opens.

### Basket (client)

| | |
| --- | --- |
| Storage | `localStorage` key `tijwa_diy_quote_basket` |
| Event | `tijwa:diy-quote-updated` |
| Item | `{ id, name, categorySlug, slug, quantity, unit, price?, priceCents?, sourceProject? }` |
| Price resolution | Prefer `priceCents`; else parse `price` string → cents |
| Project add | `addProjectToQuoteBasket` merges required/optional parts |
| Generic WhatsApp | `getWhatsAppBaseLink` / `getWhatsAppLink` → `NEXT_PUBLIC_WHATSAPP_NUMBER` (footer, announcement, product CTA — **no** DB row) |

### `DiyQuoteOrder` (server)

| | |
| --- | --- |
| Model | `DiyQuoteOrder` (`@@map("diy_quote_orders")`) |
| API | `POST /api/quote-orders` (public; `runtime = "nodejs"`) |
| Flow | Validate lead (**incl. `consent: true`**) + items → recompute prices from DB → create order **+ `DiyConsent` QUOTE_LEAD row in one transaction** → return `{ order, whatsappUrl }` → client opens WhatsApp **only after** success |
| Failure | No row (or no WhatsApp): keep basket, show retry |
| Items JSON | `QuoteOrderItemLine[]` — productId, name, slug, categorySlug, quantity, unit, unitPriceCents, lineTotalCents, sourceProject |
| Details JSON | `QuoteOrderDetails?` — quoteFor (`individual`\|`company`\|`institution`), email, companyName, kraPin, orgType, businessEmail, lpoNumber, needPdf, deliveryMethod (`collect`\|`delivery`), receivingTown, receiverPhone |
| Statuses | `NEW` → `QUOTED` → `AWAITING_PAYMENT` → `PAID` → `DISPATCHED` → `COMPLETED` (`lib/quote-order-status.ts`; labels via `quoteStatusLabel`) |
| Ops columns | `internalNotes`, `waybillNumber`, `courierPartner` (string name), `paidAt`, `dispatchedAt`, **`paymentMode`** (M-Pesa / Bank transfer / Card / Cash / Other), **`paymentCode`** (optional ref), **`packedItems`** (`string[]` productIds or `null`) — set from admin order detail |
| Reference | `Q-XXXXXX` (unique, server-generated) |
| Documents | Admin routes `/admin/quote-orders/[id]/documents/{quotation\|invoice\|receipt\|delivery-note}` — print/PDF via `window.print()` + `@media print` (no PDF library). Numbers: quote ref / `INV-…` / `R-…` / `DN-…`. Receipt only when paid. **No eTIMS control numbers invented.** Lib: `lib/order-documents.ts` |
| Admin | `/admin/quote-orders` list + `/admin/quote-orders/[id]` detail (status stepper, **payment mode + code**, **packing checklist**, delivery/ops, documents, customer + eTIMS) |
| Customers | **No `DiyCustomer` model.** `/admin/customers` groups `DiyQuoteOrder` by normalized phone (`lib/phone.ts`); detail = `/admin/customers/[phone]` |
| Libs | `lib/quote-order.ts` (`validateQuoteLead` — requires `consent`, `validateQuoteDetails`, `buildValidatedQuoteOrder`, WhatsApp + mailto builders), `components/quote-lead-form.tsx` (consent checkbox + privacy/data links) |
| UI | Cart page (`/cart`): basket steppers → lead form (audience incl. institution, details, eTIMS when org, delivery radios, **consent checkbox**) → save → open WhatsApp; confirmation shows reference + next steps |

UI copy: **Add / Cart / Order on WhatsApp** — never *Buy Now* / *Pay Now* / online-payment wording; formal *quotation* only for real quotation documents (LPO/eTIMS) (AGENTS §16–19, rev.3 shop model 2026-12-14).

---

## 8. Routes map

### Public (`app/(site)`)

| Route | Data |
| --- | --- |
| `/` | Featured categories, products, projects |
| `/products`, `/products/[category]`, `/products/[category]/[slug]` | Catalog + detail + JSON-LD |
| `/projects`, `/projects/[slug]` | Projects + BOM + add-to-cart |
| `/search` | Products + categories + projects |
| `/cart` | Cart review + lead form → `POST /api/quote-orders` + Maps (noindex; `/quote` = 308 permanent redirect here) |
| `/about`, `/contact` | Static / env-driven contact + Maps |
| `/terms`, `/privacy`, `/cookies` | Legal pages from `lib/legal-content.ts` (indexable, versioned) |
| `/data` | Download/delete personal data form (`noindex`) |

Also: `app/sitemap.ts` (includes `/terms` `/privacy` `/cookies`; `/data` omitted — noindex), `app/robots.ts`.

### Public APIs (`app/api`)

| Route | Purpose |
| --- | --- |
| `POST /api/quote-orders` | Save order lead (**requires `consent`**) + atomic DiyConsent → WhatsApp URL |
| `POST /api/consent` | Cookie banner preference proof (`COOKIE_BANNER`) |
| `POST /api/data-request` | Download JSON / hard-delete order records + consents (per-IP throttle 10/min) |
| `/api/search`, `/api/assistant` | Catalog search / project assistant |

### Admin (`app/admin`)

| Area | Paths |
| --- | --- |
| Auth | `/admin/login`, logout route, `auth-actions.ts` |
| Panel | `/admin` dashboard · categories · products (list/new/edit, price + stock) · projects (list/new/edit) · **quote-orders** (list/detail/stepper, **payment + packing**, **`/documents/{quotation\|invoice\|receipt\|delivery-note}`** print/PDF) · **customers** (list + phone detail, derived from quote orders) · **settings** (shop details + courier partners) · `/admin/more` (mobile secondary nav) |
| Upload | `/admin/api/upload-image` (Cloudinary) |

Guard: `requireAdmin()` on panel layouts/actions.

---

## 9. Environment (DIY)

Keys live in `apps/diy/.env` (values never commit):

| Key | Purpose |
| --- | --- |
| `DATABASE_URL` | Postgres for `@workspace/tijwa-db` |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | Canonical conversion number (`254…`) |
| `NEXT_PUBLIC_SITE_URL` | Absolute URL / SEO base — **`https://abilahome.com`** (prod falls back to this; never localhost) |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Image upload |
| `SESSION_SECRET` | Admin session HMAC |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Admin bootstrap (seed/login) |
| `NEXT_PUBLIC_SHOP_MAPS_URL`, `NEXT_PUBLIC_SHOP_MAPS_LABEL` | Shop Google Maps link on product/cart/contact (optional `_2` variants; component hidden if unset) |
| `COMPANY_ADDRESS`, `COMPANY_PHONE`, `COMPANY_EMAIL` | Legal/contact company details (`lib/company.ts`) — placeholder fallback `[REGISTERED ADDRESS]` / `[PHONE]`; **never invent values** |
| `COMPANY_NAME` | Optional company display name (default `Abilahome Electronics`) |
| `COMPANY_KRA_PIN` | Optional seller KRA PIN — **omit from documents when unset; never invent** |

WhatsApp number is read only via `lib/contact.ts` / env — never hardcode in components.

---

## 10. URLs & SEO data rules

- Catalog: `/products/{categorySlug}/{productSlug}`
- Projects: `/projects/{projectSlug}` (category is display label, not URL segment)
- Per-row `seoTitle` / `seoDesc` override defaults; brand in seed SEO = **Abilahome Electronics**
- Structured data: `breadcrumbJsonLd`, `productJsonLd` from `lib/seo.ts`
- No fake review stars, fake stock, or invented technical specs (AGENTS §13, §45)

---

## 11. Verification commands

```bash
# Schema
npx prisma validate --schema packages/tijwa-db/prisma/schema.prisma

# Seed data integrity (no DB)
pnpm --filter @workspace/tijwa-db db:seed:diy -- --validate

# DIY typecheck / lint (package name is `diy`, not @workspace/diy)
pnpm --filter "./apps/diy" typecheck
pnpm --filter "./apps/diy" lint

# Optional: push schema + re-seed live catalog
pnpm --filter @workspace/tijwa-db db:push
pnpm --filter @workspace/tijwa-db db:seed:diy          # add --prune if needed
```

Lint baseline: **0 errors / 5 warnings** (unused `ProjectListItem`, setState-in-effect in `cart-client`, unused `Geist`, 2× `any` in `lib/products.ts`).

---

## 12. Hard rules (quick checklist)

1. Brand strings = **Abilahome Electronics** everywhere customer-facing.  
2. DIY tables only under `diy_*` / `Diy*`; never contaminate web/welding models.  
3. Prices in **cents**; cart is client-side until submit — then `DiyQuoteOrder` is saved before WhatsApp.  
4. One unified product model; specs/images/steps as Json via parsers.  
5. No payment/inventory/CRM models without an explicit product decision; the only order model is `DiyQuoteOrder` (shop rev.3). `DiyProduct.stockQty` is optional operator stock (`null` = not tracked) — **never invent stock**; no warehouse/reservation models.
6. Project `category` is free text; product `categoryId` is a real FK.  
7. Re-seed is the source of catalog truth for demo content; admin edits win for live overrides until re-seed.  
8. Always run `--validate` before considering seed edits done.
