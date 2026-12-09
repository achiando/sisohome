# Plan — DIY catalog seed: 4 scraped sources → shop (price rule + taxonomy + specs)

**Status:** draft for operator approval (recon complete, nothing built) · **App:** `apps/diy` · **Brand:** Abilahome Electronics
**Date:** 2026-12-07 · **Depends on:** `packages/tijwa-db/data/*.json`, `src/seed-diy.ts`, `src/seed-diy-data.ts`, Prisma DIY models
**Out of scope:** schema migrations (no new columns), cart/checkout, stock management UI, Merchant Center, admin UI changes (except the scale fix in Phase 6 if approved)

---

## 1. Problem

The shop has **835 curated products** (12 categories) seeded from `src/seed-diy-data.ts`. Four scraped catalogs sit idle in `packages/tijwa-db/data/` and have never been converted:

| File | Products | Platform | Price field | Category signal | Spec signal |
| --- | --- | --- | --- | --- | --- |
| `pixelelectric.json` | 4,945 | BigCommerce | `price_cents` (KES×100) | `category_path` (590 paths, 5 empty) | `description` "Specifications:" sections + pipe tables |
| `nerokas.json` | 2,190 | OpenCart | `price_cents` | `category_name` (117 values, 89 null) | `short_description` packed spec strings |
| `universaltech.json` | 715 | WooCommerce | `price_cents` | `categories` (59 labels, `ALL PRODUCTS` 367 junk) | prose only — no structured specs |
| `ktechnics.json` | 688 | Shopify | `variants[0].price` (KES string) | `tags` + `product_type` (83 values, 165 products no tags) | `body_html` HTML (some Google-Sans junk) |
| **Total raw** | **8,538** | | | | |

Open decisions parked in STATUS.md (~517–523): merge vs separate, quote-only handling, taxonomy mapping.

### Verified facts that shape this plan (recon 2026-12-07)

- **Dedup:** title → slug collapses **215** duplicates → **8,323 unique** (PE 4,935 · NR 2,032 · UT 700 · KT 656). 0 duplicate normalized names remain after dedup.
- **Overlap with curated seed: exactly 10 exact names** (DHT11, DHT22, HC-SR04, HC-SR501, KY-040, TB6600, INA219, JSN-SR04T, PN532, ADS1115). Curated versions are richer (specs/images/queries) and 32 projects link to them → **curated wins**, scraped copies dropped.
- **Price buckets (post-dedup, pre-rule):** zero/quote-only **1,220** (PE 1,118 · KT 96 · UT 6) · ≤ KSh 500 **4,258** · > KSh 500 **2,845**. **All 8,538 prices are whole shillings** → ×1.3 / ×1.5 land on integer cents.
- **Post-rule projection:** zero 1,220 (unchanged) · > KSh 500 → 3,500 · ≤ KSh 500 → 3,603. Range KSh 3 – 1,105,000.
- **Live DB:** 835 products (0 zero · 214 >500 · 621 ≤500), names all ≤80 chars, 0 missing specs, 450 pack products, 32 projects. All images local under `/seed/`.
- **Stale brand:** live `seoTitle` still says `… | TijwaWelders DIY` (deferred re-seed) — this re-seed fixes it free (`Abilahome Electronics` already the pattern in `seed-diy-data.ts:8474`).
- **SEO name lengths (post-dedup):** p50 37 · p90 64 · p99 108 · max 168 · **339 names >80 chars** need truncation.
- **Category fit:** keyword classifier into the **existing 12 categories covers only ~70.9%** (5,898/8,323). Into a 16-cat target set it covers **~96.9%** (8,064) with 259 unclassified. Biggest forced misfits today: lab trainers ≈1,105 PE products (`engineering-lab-trainers` 1,062 + `more-categories` trainer children), power supplies, 3D-printing parts, audio/display gear.
- **Descriptions:** 14 products with no description at all (KT 1, NR 13); PE has **239** `short_description` values that are the store tagline ("Kenya's Biggest Robotics…"), not product copy; all 8,538 titles non-empty.
- **SKU:** present on 7,325/8,323; UT `sku` polluted with `"Category: …"` junk in 44/700.
- **Images:** avg ~2/product (KT 2.03, PE 2.0, NR 1.82, UT 1.33) on hosts `cdn.shopify.com`, `cdn11.bigcommerce.com`, `store.nerokas.co.ke`, `universaltechelectronics.com`. Existing `apps/diy/public/seed/` = **1,600 files / 325 MB, tracked in git**. `next.config.ts` `remotePatterns` allows only `placehold.co` + `cloudinary` → **external hotlinks break `next/image`** today.
- **Scale:** `getAllProducts()` / `getProductsByCategory()` have no default `take`; `ProductCatalog` is a client component receiving **all** products as props (client `Show more` only hides them). At ~9.1k products the `/products` and big-category RSC payloads go multi-MB. Search index (in-memory, 60s TTL) and sitemap are fine.
- **Stock contract:** SCHEMA/AGENTS "never invent stock"; `stockQty` comment: `null` = not tracked, `0` = out of stock. Scraped availability counts exist (PE 4,143 in/802 OOS · NR 1,223/967 · UT 640/75 · KT variants 976/381) but quantities are stale day-one.

---

## 2. Operator rules (locked)

| # | Rule |
| --- | --- |
| R1 | **Price rule:** > KSh 500 → **×1.30**; ≤ KSh 500 → **×1.50** (KSh 500 exactly takes ×1.50). Applies to scraped prices **and** existing curated seed prices. Zero stays zero (quote-only → "Price on request"). |
| R2 | **No fabricated content.** Specs/descriptions come from source text or facts parsed out of the source title/category. Not invented: specs, stock quantities, addresses. |
| R3 | Brand everywhere = **Abilahome Electronics** (never ODHERU / TijwaWelders). Quote language only — never "Add to Cart". |
| R4 | **Curated seed wins** any slug collision (the 10 overlaps). Existing 32 project links untouched. |
| R5 | No schema changes. Source provenance lives in intermediate JSON only, never in the DB. |
| R6 | Seed stays idempotent: upsert by slug, `--prune` semantics unchanged, re-run = same DB. |

---

## 3. Decisions needed (recommendations)

| # | Decision | Recommendation | Why |
| --- | --- | --- | --- |
| D1 | **Taxonomy: keep 12 or expand?** | **Expand to 16** — keep existing 12 (sortOrder 1–12), add `power-energy`, `audio-display`, `3d-printing-cnc`, `lab-trainers` (sortOrder 13–16) | Fit into 12 is only ~70.9%. `lab-trainers` alone ≈1,105 PE products (institutions buy differently than hobbyists; `tools-workshop` is a wrong fit). Power / audio-display / 3D-printing are distinct shopping intents currently jammed into `electrical` + `modules-boards`. |
| D2 | **Images: local mirror vs hotlink vs Cloudinary?** | **Cloudinary upload — ALL images per product, in-memory Buffers only (operator decision 2026-12-08)**: `mirror-scraped-images.ts` downloads **every distinct** `imageUrls[]` entry (dedupe by host+path; 10,746 images across 8,296 scraped products — avg ~1.3, up to 9) → sharp downscale (max edge 1000px, JPEG q78, EXIF stripped; decodes jpeg/png/**webp/avif** — Shopify serves both) → signed upload with full `public_id = diy/seed/<slug>` for image 1 then `diy/seed/<slug>_2`, `diy/seed/<slug>_3`… — **no `folder` param** (full public_id is deterministic in both fixed and dynamic folder modes; `_` separator because all scraped slugs are pure kebab, so `<slug>_2` cannot collide with a sibling slug while `<slug>-2` could) — (same sha1 pattern as `app/admin/api/upload-image/route.ts` but signing `overwrite&public_id&timestamp`, creds from `apps/diy/.env`, cloud `dclawgs0f`) → store **all** returned `secure_url`s in `images[]` (write back to `seed-scraped.json` **and** the DB row so re-seeds keep them). **Downloads stay in memory as Buffers end-to-end (download → sharp → upload; nothing is ever written to disk — no temp files, nothing in `apps/diy/public/seed/`).** Hosts handled: `cdn11.bigcommerce.com`, `store.nerokas.co.ke`, **`cdn.shopify.com`** (browser UA + retry/backoff), `universaltechelectronics.com`. `res.cloudinary.com` already in `next.config.ts` remotePatterns. Failures → Wikimedia/Openverse by `imageQuery` through the same buffer→upload path; still-failing → `/seed/<slug>.jpg` placeholder + listed in report. Idempotent: skip a product when its row already holds ≥ expected count of `res.cloudinary.com` URLs (unless `--force`). | Operator: "uploading this seeding image to our server maybe cloudinary"; 2026-12-08: "for a product we should get all images not just one… temporarily download after its uploaded [it] are removed… we also have some which used shopify". Zero new repo weight, CDN delivery, reuses the app's existing Cloudinary account + upload pattern (no SDK — plain `fetch` + FormData). |
| D3 | **Stock** | **`stockQty = 10` for every product** — scraped and curated — regardless of source availability/null/zero (operator decision). Seed writes it on create **and** update. | Operator: "for stock all should have a stock of 10". Overrides the schema's "never invent stock" default as an explicit operator inventory statement. Storefront never displays stock (admin-only badges; 10 > low-stock threshold 5). Structured data stays `PreOrder` (quote-first) — no fake InStock schema. Note: re-seed resets any admin-edited stock back to 10. |
| D4 | **Price-rule rounding** | **No whole-KSh forcing — round only as needed**: `Math.round(cents × mult)` to integer cents (e.g. 49,900 × 1.3 → 64,870 = KSh 648.70) (operator: "do not round as needed" → plain cents rounding) | `priceCents` is `Int`; plain `Math.round` is the minimal rounding. `formatKsh` renders ≤2 decimals. |
| D5 | **Activation volume** | Seed all 8,323 scraped products **active** in one pass, after `--validate` + report review | Alternative: seed `isActive: false` for staged admin review — but `seed-diy.ts` hardcodes `isActive: true` on upsert; would need extra code. |
| D6 | **Storefront scale fix in this phase?** | **Yes, minimal fix**: server-side `take` (initial 48) + `GET /api/products?category=&page=&sort=&q=` for "Show more" on `/products` and category pages (full-set sort/search server-side per §7 — single `getCatalogPage` source shared by SSR page 1 and the API, stable `id` tiebreak) | Without it `/products` serializes ~9.1k cards to the client (multi-MB). Deferrable — pages work, just slow. |
| D7 | **Price-rule location** | Apply once at write time in `seed-diy.ts` (`priceCents = applyPriceRule(...)`); data files keep **raw** prices + `sourcePriceCents` for audit | One visible source of truth for the pricing policy; files stay reconcilable vs vendor sites; idempotent because raw never changes; never double-applied. |
| D8 | **Seed-file architecture** | New generated file `packages/tijwa-db/data/seed-scraped.json` (DiySeedProduct-shaped + provenance), merged by `seed-diy.ts` at load. Curated `seed-diy-data.ts` stays hand-edited (plus 4 category entries + one-time price rewrite for R1). | Keeps the 9,666-line curated file readable; scraped rows are machine output; provenance (R5) never reaches the DB. |

---

## 4. Goals (acceptance)

| # | Goal | Done when |
| --- | --- | --- |
| G1 | All four catalogs converted | `data/seed-scraped.json` exists and passes the same validation as the curated seed |
| G2 | No duplicates | Merged set has no duplicate slugs; the 10 overlaps resolve to the curated row (logged) |
| G3 | Price rule applied | Every non-zero product price = rule(raw) — scraped **and** curated; zeros stay 0 and render "Price on request" |
| G4 | Taxonomy (D1) | Every product in a valid category; report shows exact per-category counts; nothing uncategorized beyond a reviewed manual list |
| G5 | Specs on every product | `specifications.length ≥ 1` for all rows; values traceable to source text/title/category (report shows tier coverage) |
| G6 | SEO-clean names | `seoTitle = "<name> | Abilahome Electronics"`, name portion ≤80 chars (word-boundary); **0** rows contain "TijwaWelders" |
| G7 | Images resolve | Every active product has a working local `/seed/…` image (or explicit placeholder); `credits.json` covers scraped sources |
| G8 | Nothing curated broke | 32 projects render with their parts; the 10 overlaps keep curated specs/images/queries; admin product list works |
| G9 | Verification green | `seed-diy --validate` ✓ · `pnpm --filter ./apps/diy typecheck` ✓ · targeted eslint ✓ · HTTP spot-checks 200 · `pnpm build` (operator) |

---

## 5. Architecture

```text
packages/tijwa-db/
  data/
    ktechnics.json | pixelelectric.json | nerokas.json | universaltech.json  (input, untouched)
    seed-scraped.json          ← GENERATED: final rows (+ provenance, ignored at seed time)
    convert-report.md          ← GENERATED: counts, dedup log, truncations, unclassified list
  src/
    seed-diy-data.ts           ← curated seed (edit: +4 categories D1; prices stay raw pre-rule)
    seed-diy.ts                ← + applyPriceRule at write, + load/merge seed-scraped.json, + stockQty 10, + validate its rows
    convert-scraped.ts         ← NEW: stages 1–6 + 9 (pnpm exec tsx src/convert-scraped.ts)
    mirror-scraped-images.ts   ← NEW: download/downscale vendor photos → signed Cloudinary upload (D2)
```

Pipeline (pure stages over rows; every decision logged):

```text
load 4 files → normalize fields → SEO names/descriptions → slugify + dedup (+ drop curated overlaps)
  → category assignment → specs extraction → price-rule preview (rule executes at seed time)
  → image plan (Cloudinary) → stock (10) → emit seed-scraped.json + convert-report.md
  → mirror-scraped-images.ts (own network phase) → seed-diy.ts merge + applyPriceRule
```

Price rule (D7, D4 rounding) — single implementation used by the seed for both datasets:

```ts
const PRICE_RULE = { thresholdCents: 50_000, above: 1.3, atOrBelow: 1.5 }
function applyPriceRule(cents: number): number {
  if (cents <= 0) return 0
  const mult = cents > PRICE_RULE.thresholdCents ? PRICE_RULE.above : PRICE_RULE.atOrBelow
  return Math.round(cents * mult) // integer cents only — no whole-KSh forcing (D4)
}
// seed write: priceCents: applyPriceRule(Math.round(product.price * 100))
```

---

## 6. Stage-by-stage specification (data by data)

### Stage 1 — Field normalization (per source)

Target row shape (superset of `DiySeedProduct`; provenance dropped at seed time):

```ts
type ScrapedRow = DiySeedProduct & {
  source: "ktechnics" | "pixelelectric" | "nerokas" | "universaltech"
  sourceId: string
  sourceUrl: string
  sourcePriceCents: number      // raw, pre-rule (audit)
  sourceCategoryPath: string[]
  imageUrls: string[]           // vendor URLs, for the mirror step
  availability: "in" | "out" | "unknown"
}
```

| Target | ktechnics (Shopify) | pixelelectric | nerokas | universaltech |
| --- | --- | --- | --- | --- |
| `name` | `title` | `title` | `title` | `title` (strip trailing `"Category: …"` junk) |
| `sourceId` | `variants[0].id` (fallback `id`) | `product_id` | `sku` (fallback `product_id`) | `post-id` / `product_id` |
| `sourcePriceCents` | `round(parseFloat(variants[0].price) * 100)` | `price_cents` | `price_cents` | `price_cents` |
| `sourceCategoryPath` | `tags[]` (+`product_type`) | `category_path[]` (drop junk head `more-categories`) | `[category_name]` (null → `[]`) | `categories[]` minus `ALL PRODUCTS` / `Uncategorized` |
| `imageUrls` | `images[].src` | `images[]` (or `image`) | `images[]` | `images[]` |
| `availability` | `variants[0].available` | `availability` | `availability` | `availability` |
| copy | strip HTML from `body_html`; tagline/empty `short_description` → first sentence of `description` | `description` primary (skip 239 tagline shortDescs), `short_description` fallback | `short_description` primary, `description` fallback | `description` (prose) |
| `unit` | pack rule below | pack rule | pack rule | pack rule |

**Pack rule (all sources):** title matches `\b(\d+)\s*(pcs|pc|pieces|pack)\b` (case-insensitive; never `mm`/`mm²`/`g`) → `unit = "Pack of N"`, append `"(Pack of N)"` to `name` if absent, add spec `{label: "Pack size", material: "N", pieces: N}` (satisfies existing validation). Otherwise `unit = "Each"`.

**Degenerate copy (14 products, R2):** both descriptions empty → `shortDesc` = cleaned title, `description` = rendered extracted specs (facts only). PE tagline shortDescs (239) → discard, use `description`.

### Stage 2 — SEO name/description normalization (operator: "adjust the descriptions and name so they will work")

Copy hygiene — every emitted row must satisfy seed validation **and** render correctly:

- `name`, `shortDesc`, `description` all non-empty after cleaning (validation fails otherwise; 14 degenerate rows handled in Stage 1).
- Strip HTML tags, decode entities, collapse whitespace; discard PE tagline `short_description` boilerplate (239 rows) in favour of real `description` text.
- `shortDesc` ≈ one clear sentence (≤ ~160 chars, word boundary); `description` = shortDesc + longer source prose/specs — real source text only, no invented copy (R2/AGENTS 13).
- `alt` text = cleaned name (meaningful, not keyword-stuffed).

Name normalization:

1. Decode HTML entities (`&amp; &quot; &#039; &nbsp; …`) — UT titles contain them.
2. Collapse whitespace; ` | ` inside titles → ` – `.
3. Strip store-brand leakage (`TijwaWelders`, `ODHERU`, `Abilahome` inside scraped names).
4. Name >80 chars → truncate at word boundary ≤80, drop trailing punctuation (**expect 339** — every one listed in report).
5. `seoTitle` = `${name} | Abilahome Electronics` (name portion ≤80 keeps total ≈ ≤110).
6. `seoDesc` = first ~155 chars of `description` at a word boundary.
7. `slug` = `slugify()` semantics (`lib/validate.ts`: lowercase, strip `['’]`, non-alphanumerics → `-`), cap 80 at word boundary; collisions get `-2`, `-3`…

### Stage 3 — Dedup & merge

1. Stage-2-normalize + slugify all 8,538 names.
2. Group by slug; winner by source preference **PE > NR > KT > UT** (richest structured data first). Expect **215 removals** — log each with winner source.
3. **Drop any row whose slug exists in curated `diyProducts`** (the 10 overlaps) — log "curated wins".
4. Result: **8,323 rows** entering category assignment.

### Stage 4 — Category assignment

Three-tier lookup, first hit wins, every decision logged:

1. **Source-path mapping table** (primary): explicit `sourcePath → targetSlug` map authored in `convert-scraped.ts` from the real inventory —
   - PE: 590 paths / 506 last-segments (top: `resistor` 278, `capacitor` 216, `analog-electronics` 249, `transistor-mosfet` 89, `robot-kits` 43, …); drop junk head `more-categories`, keep meaningful tail.
   - NR: 117 `category_name` values (top: `Carbon film & metal film Resistors` 248, `Prototyping tools` 76, `SMD Resistor` 71, `Tools` 61, …); 89 nulls → tier 2/3.
   - UT: 59 labels after removing `ALL PRODUCTS` (367) + `Uncategorized` (184).
   - KT: 83 tags/types; 165 products with none → tier 2/3.
2. **Title keyword rules** for unmapped paths / missing categories (ordered, first match wins; refine until report's unclassified bucket is tiny).
3. **Fallback:** nearest mapped parent segment, else `electronics-components`, row listed in the report for manual review.

If **D1 = 16 categories**, new slugs:

| New slug | Pulls from | Indicative size |
| --- | --- | --- |
| `lab-trainers` | PE `engineering-lab-trainers` (1,062 + variants ≈ 1,105 incl. `more-categories` trainer children), NR/UT trainer items | ~1,100+ |
| `power-energy` | PSUs, buck/boost, chargers, batteries, transformers, solar (PE `batteries-accessories`, NR `Adapters and Power Supplies`, keyword hits) | ~600–1,000 (exact after mapping) |
| `audio-display` | speakers, amps, LED strips/displays, audio modules | ~300–700 (exact after mapping) |
| `3d-printing-cnc` | PE `3d-printer-cnc-parts`, filament/nozzle/hotend items across sources | ~200–400 (exact after mapping) |

Existing 12 keep slugs/sortOrder 1–12; new four get sortOrder 13–16 with real shop-written `name` + `description` copy (not scraped).

### Stage 5 — Specifications (R2: extract, never invent)

Per source, first hit; every product must end with `specifications.length ≥ 1`:

1. **Structured extraction**
   - PE: parse `Specifications:` / `Features:` blocks and pipe tables (`Material | PLA …`) → `{label, material}` pairs.
   - NR: split packed `SpecificationsPower (Watts) 0.5 …Resistance 39K OHMSTolerance +- 1%…` using a known-label lexicon (`Power (Watts)`, `Resistance`, `Tolerance`, `Voltage`, `Current`, `Capacity`, `Type`, `Material`, …) + value patterns (`±`, `OHMS`, `W`, `%`, ranges).
   - KT: strip HTML → keep `Technical Specifications` tables / bullets; discard Google-Sans junk wrappers (seen on `L3G4200D`).
   - UT: **no structured specs** → tier 2.
2. **Title-fact extraction (all sources, supplements tier 1):** measurable facts the title itself states — voltage (`5v`, `1000V`), resistance (`10k`, `3.0M OHM`), capacitance (`100nF`), current, frequency, dimensions (`40x10x4mm`), count (`8-channel`, `10pcs`), interface (`I2C`, `SPI`, `UART`). Real source facts, not guesses.
3. **Honest fallback (never a technical claim):** `{ label: "Product category", material: <target category display name> }` — true, sourced, satisfies validation. Report counts per tier; **target ≥70% of products with ≥1 spec beyond the fallback** (search ranks `spec value +8`).

`description` keeps whatever tier 1 didn't consume.

### Stage 6 — Price rule (R1, D7, D4)

- Data keeps **raw** prices (`sourcePriceCents`; curated `Row.price` in KSh).
- `seed-diy.ts` applies `applyPriceRule()` on write — one place, both datasets.
- Rounding (D4, operator): **no whole-KSh forcing** — `Math.round(cents × mult)` to integer cents only (49,900 × 1.3 → 64,870 = KSh 648.70).
- Expected merged post-rule buckets: quote-only **1,220** · ≤ KSh 500 **~3,603** scraped + 931 curated · > KSh 500 **~3,500** scraped + 278 curated. Range ≈ KSh 3 – 1,105,000.
- Report: buckets before/after + 20 sample rows (raw → final).
- No rewrite of curated `Row.price` values — raw stays pre-rule; rule executes only in `seed-diy.ts`.

### Stage 7 — Images (D2, operator: Cloudinary — all images, in-memory Buffers only)

1. Converter keeps `imageUrls[]` (vendor URLs, all of them) + sets `diyImageQueries[slug]` = product name (satisfies seed validation; Wikimedia fetcher never runs when a Cloudinary URL is present).
2. **`mirror-scraped-images.ts`** (own network phase): per row, **every distinct** `imageUrls[]` entry (dedupe key = host+path, drop tracking query — BigCommerce `?c=` variants collapse) → download **in memory as a Buffer** (browser UA + 3 retries/backoff; Shopify CDN needs a browser UA and may serve `.webp`/`.avif`) → `sharp` decode (jpeg/png/webp/avif) → downscale (max edge 1000px, JPEG q78, EXIF stripped; new devDependency `sharp` of `tijwa-db`) → signed Cloudinary upload with full **`public_id = diy/seed/<slug>`** (image 1), `diy/seed/<slug>_2`, `diy/seed/<slug>_3`… — **no `folder` param** (full public_id works in both fixed and dynamic folder modes; `_` separator cannot collide with sibling kebab slugs):
   - Same pattern as `apps/diy/app/admin/api/upload-image/route.ts`: `sha1(overwrite=true&public_id=<full pid>&timestamp=… + CLOUDINARY_API_SECRET)` → `POST https://api.cloudinary.com/v1_1/<cloud>/image/upload` with plain `fetch` + FormData (no SDK).
   - Creds from `apps/diy/.env`: cloud `dclawgs0f`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.
   - **Download → sharp → upload all happen on in-memory Buffers — nothing is ever written to disk (no temp files) and no image ever lands in `apps/diy/public/seed/`.**
   - Store **all** returned `secure_url`s in `images[]` (alt = product name), then write the array back into the `seed-scraped.json` row **and** update the DB row (`prisma.diyProduct.update`) so both re-seeds and the live DB keep them; `res.cloudinary.com` already allowed in `next.config.ts` remotePatterns.
3. **Idempotency:** skip a product when its row already holds ≥ distinct-source count of `https://res.cloudinary.com/` URLs (unless `--force`); partial rows resume with the missing images only; successes/failures written to a report next to `convert-report.md`.
4. **Failures** (every vendor URL dead): Wikimedia/Openverse by `imageQuery` through the **same buffer→upload** path; still nothing → `images = [{ url: /seed/<slug>.jpg }]` placeholder, listed in the report for retry.
5. Existing gradient-placeholder generator stays the last-resort fallback so no card is empty. Curated 835 keep the existing `seed-diy --images` Wikimedia→local path (separate, already-populated flow).
6. Budget ≈ 10.7k uploads / ~1–2 GB transferred (originals downscaled in memory before upload; buffers discarded).

### Stage 8 — Stock (D3, operator: all 10)

- **`stockQty = 10` for every product** — scraped and curated — regardless of source availability/null/zero (operator: "for stock all should have a stock of 10 even if the source shows null or zero").
- Seed writes `stockQty: 10` on create **and** update (re-seed resets admin-edited values — accepted).
- Scraped availability counts stay provenance-only; never used for stock.
- Storefront never displays stock (admin dashboard badges only; 10 > low-stock threshold 5). Structured data remains `PreOrder` (quote-first) — no InStock claim.

### Stage 9 — Emit

- `data/seed-scraped.json`: `{ meta: { generatedAt, priceRule, counts… }, products: ScrapedRow[] }`.
- `data/convert-report.md`: stage counts, 215 dedup decisions, 10 curated-wins, 339 truncations, final category distribution, spec-tier coverage, price buckets, manual-review list, image failures.
- Converter re-runnable; inputs immutable → same output (plus timestamp).

### Stage 10 — Seed run

```bash
pnpm --filter ./tijwa-db exec tsx src/convert-scraped.ts       # + report review
pnpm --filter ./tijwa-db exec tsx src/mirror-scraped-images.ts # D2 Cloudinary upload (network phase)
pnpm --filter ./tijwa-db exec tsx src/seed-diy.ts --validate   # combined validation (curated + scraped)
pnpm --filter ./tijwa-db run db:seed:diy                        # upserts; --prune if removing rows
```

No `db:push` expected (R5 — no schema change). Validation additions: also validate `seed-scraped.json` rows (kebab slug, price ≥0, ≥1 spec, pack consistency, image query present, known `categorySlug`).

---

## 7. Storefront scale (D6)

| Surface | Today | Change |
| --- | --- | --- |
| `/products`, category pages | `getAllProducts()` / `getProductsByCategory(slug)` — no take; all rows into `ProductCatalog` props | Server `take` initial 48 + `GET /api/products?category=&page=&sort=&q=` "Show more" (mirror existing `/api/search` pattern); `getCatalogPage` in `lib/products.ts` is the single source for SSR page 1 and the API |
| `ProductCatalog` | client filter/sort/Show more over full array | full-set sort/filter server-side: `useDeferredValue` search + sort select refetch via API (sequenced requests, deduped Show more, retry state); count line `X of Y products` |
| `/api/search` | in-memory index, 60s TTL | no change (9k rows fine) |
| `app/sitemap.ts` | all products | fine to 50k URLs; no change |
| Home / footer category lists | 12 categories | 16 — render fine |

If D6 = defer: seed anyway, accept slow `/products` until a follow-up.

---

## 8. Verification

- [x] `convert-scraped.ts` runs clean; `convert-report.md` reviewed (dedup=215, curated-wins=10, truncations=339, unclassified only on the manual list) — **8,297 rows** (plan's 8,323 pre-dedup estimate)
- [x] `seed-diy.ts --validate` passes on combined set; per-category counts match report — 16 cats / **9,132** products / 32 projects; seeded 9,132/9,132 in 41s
- [ ] `pnpm --filter ./apps/diy typecheck` ✓ · targeted eslint ✓ · `pnpm build` (operator) — **typecheck + lint 0 errors done; `pnpm build` still operator**
- [x] DB spot-checks: total = 835 + **8,297**; zero-price count = 1,220; samples match rule (5500 → 7150 · 250 → 375 · 499 → 749); `seoTitle` contains "Abilahome Electronics"; **0 rows** contain "TijwaWelders"
- [x] HTTP on dev: `/`, `/products`, 2–3 category pages (incl. `lab-trainers` if D1), 2 product pages (one curated overlap e.g. `dht11-…`, one scraped), `/search?q=hc-sr04`, a `/projects/[slug]` with an overlap part, `sitemap.xml` — **all 200** (2026-12-09; D6 API suite 10/10 also green)
- [ ] Quote flow end-to-end on a scraped product (Add to Quote → /quote → totals) — **operator browser pass**
- [x] Images: no broken `<Image>` src; products with multiple source images show **all** of them (`images[]` length ≥ distinct vendor count); sampled Cloudinary URLs (incl. Shopify-sourced) return 200; **no temp files created during run (Buffers only)**; `apps/diy/public/seed/` untouched by the mirror; failures (if any) on `/seed/` placeholders + listed in report — **mirror 10,741 uploads / 0 failures / 0 placeholders; DB 8,297/8,297 cloudinary; `public/seed/` 0 files newer; multi-image payload e.g. `2-wheel-smart-robot-chassis-2wd` n=6**
- [x] STATUS.md updated (seed section, verification block, decisions) and committed **with** the work — **updated + committed 2026-12-09 (`5a709bc` seed, `4f8fd79` homepage, `5ba30fe` admin fix)**

---

## 9. Risks

| Risk | Mitigation |
| --- | --- |
| Cloudinary upload failures (rate limits, dead vendor URLs) | retry/backoff + idempotent re-runs (resume missing images only); dead vendor URLs → Wikimedia via same buffer→upload path; listed in report |
| `/products` payload blow-up | D6 fix lands **before** activating scraped rows, or accept temporary slowness |
| NR packed-spec parsing brittle | lexicon + value patterns; tiers 2–3 cover rest; report shows tier distribution |
| UT has no structured specs | title-fact extraction + honest category fallback; prose still in `description` |
| Category map misses long-tail paths | 3-tier fallback + manual-review list; re-run converter after edits |
| Curated products overwritten | Stage 3 drops scraped rows whose slug exists in `diyProducts` |
| Price rule applied twice | Rule lives only in `seed-diy.ts` write path; data stays raw; never baked into JSON |
| Long-tail titles → bad slugs/SEO | Stage 2 truncation + collision suffixes; report lists all 339 |
| Re-seed resets admin-edited stock to 10 | Accepted (D3 operator rule); noted in admin docs |

---

## 10. Build order

| Phase | Work | Est. |
| --- | --- | --- |
| 0 | Operator answers **D1–D8** — **done 2026-12-07** (approved with D2/D3/D4 modifications) | ✓ |
| 1 | `convert-scraped.ts` Stages 1–4 + report; review (categories, dedup, names) | main build |
| 2 | Stages 5–6, 8 (specs, price-rule preview, stock) + `seed-scraped.json` | main build |
| 3 | `seed-diy.ts` merge + `applyPriceRule` + `stockQty: 10` + validation; `--validate` green; add 4 categories (D1) | small |
| 4 | Seed dev DB; SQL/HTTP spot-checks; brand/seoTitle sweep | small |
| 5 | Images (D2): `mirror-scraped-images.ts` (sharp + signed Cloudinary upload) + run | network-bound |
| 6 | Storefront scale fix (D6) + typecheck/eslint/build | medium |
| 7 | STATUS.md update; commit when asked | small |

Phases 1–3 = one PR-sized chunk; 5 and 6 can parallelize after 4.

---

## 11. Explicit non-goals

- Inventing specs, prices, or street addresses (stock = 10 is an explicit operator rule, D3)
- Schema migrations / new columns (R5)
- Cart, checkout, payment, shipping
- Merchant Center / Google feed work
- Rewriting the curated 835 products' copy (their prices go through R1 at write; their stock set to 10 per D3)
- Hotlinking images to vendor CDNs (D2 = Cloudinary instead)

---

## 12. Decision log

| Date | Decision |
| --- | --- |
| 2026-12-07 | Recon complete: all counts, buckets, category/spec/image/scale facts verified (see §1). Plan drafted. |
| 2026-12-07 | **Plan approved by operator** with modifications: D2 → Cloudinary upload; D3 → stockQty 10 for all products; D4 → no whole-KSh rounding (integer cents only); names/descriptions adjusted so they "work" (Stage 2 copy hygiene). |
| 2026-12-07 | D1 taxonomy = 16 categories (4 new: power-energy, audio-display, 3d-printing-cnc, lab-trainers). |
| 2026-12-07 | D5 seed all 8,323 scraped products active in one pass. |
| 2026-12-07 | D6 storefront scale fix (server take 48 + paginated `/api/products`) in this effort. |
| 2026-12-07 | D7 price rule executes only in `seed-diy.ts` write path; data files keep raw prices. |
| 2026-12-07 | D8 separate `data/seed-scraped.json` merged by the seed (curated file untouched). |
