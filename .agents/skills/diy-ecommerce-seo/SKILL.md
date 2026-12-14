---
name: diy-ecommerce-seo
description: >
  Abilahome Electronics (apps/diy) Google ecommerce SEO compliance checklist and audit status —
  the project-specific companion of the generic `ecommerce-seo` skill.
  Use when changing DIY routes, metadata, sitemap, robots, structured data, internal links,
  product/category/project pages, or when asked whether DIY is SEO-friendly / Google-accessible.
  Grounded in Google Search Central ecommerce docs (fetched via webfetch/agent-reach).
---

# DIY Ecommerce SEO — Abilahome Electronics

**Standard (generic, publishable):** `.agents/skills/ecommerce-seo/SKILL.md` in this repo —
all checklists, red flags, and verification live there; this file records **DIY status only**
and app-specific wording rules. Keep the two in sync when Google guidance changes.

**Authority:** Google Search Central ecommerce guide  
https://developers.google.com/search/docs/specialty/ecommerce

**Brand (non-negotiable):** **Abilahome Electronics** only — never ABILA, ODHERU, or TijwaWelders as the site identity (`apps/diy/SCHEMA.md`).

**Business model:** Product discovery + **shop** (final listed prices, cart) with **WhatsApp order confirmation** — **no online payment**. Language: *Add* / *Cart* / *Order on WhatsApp*; never *Buy Now* / *Pay Now* (payment never happens online). (Rev. shop change 2026-12-14; former quote-model wording retired.)

**When researching Google docs:** prefer `webfetch` on the URLs below (or agent-reach if webfetch fails). Do not invent SEO rules from memory when a doc URL is listed.

---

## 1. Google ecommerce checklist → DIY status

Audit date: **2026-12-03** (source audit; re-verify after every SEO-affecting change).

### Crawl / index / launch

| Google guidance | DIY implementation | Status |
| --- | --- | --- |
| Verify site + submit sitemap (launch doc) | `app/sitemap.ts` + `app/robots.ts` point at `/sitemap.xml` | ✅ present (ops: GSC verify still external) |
| robots.txt | `allow: /`, `disallow: /admin`, sitemap URL; explicit allow for `GPTBot` / `ChatGPT-User` / `OAI-SearchBot` | ✅ |
| Product feed (ChatGPT / OpenAI Commerce) | `GET /feed/products.jsonl` (hosted-URL delivery) + `GET /feed/products.csv` (manual upload), mapper `lib/feed.ts`, ISR 1h; **fields = all 11 required** (9 basic + `target_countries`/`store_country` = `["KE"]`/`KE`, user-confirmed **KE/KES**) **+** optional `product_category` + `additional_image_urls` (1,251 rows); all other spec optional fields omitted (never placeholders); excludes `priceCents ≤ 0`; brand falls back to store name | ✅ 2026-12-12 (all 11 present on 7,912/7,912 rows; KE acceptance at onboarding = gap 13) |
| Search results / filters not indexed | `/search` `robots.index: false` | ✅ |
| Filter/sort variants noindexed | `/projects?category=` → `robots.index: false` when filter set | ✅ |
| Cart not a landing page | `/cart` `robots.index: false`; `/quote` is a 308 permanent redirect to `/cart` (kept stub so old links/bookmarks work) | ✅ |
| Self-canonical on indexable pages | `alternates.canonical` on home, products, categories, product detail, projects, project detail, about, contact, cart | ✅ |
| Descriptive hierarchical URLs | `/products/{category}/{slug}`, `/projects/{slug}` — no DB ids | ✅ |
| Unique URL per paginated page | Category/product lists render full sets (no `?page=` yet); if pagination is added, each page needs its own URL + sequential `<a href>` | ⚠️ future |
| Don't use `#fragments` for content | N/A | ✅ |
| Empty categories: noindex | Empty category `robots.index: false` when `products.length === 0` | ✅ |

### Site structure / internal links (crawl graph)

| Google guidance | DIY | Status |
| --- | --- | --- |
| Menu → categories → products | Header + home category chips + `/products` + category pages | ✅ |
| Category links to **all** products in category | `getProductsByCategory` full list on category page; sitemap lists every active product | ✅ |
| Real `<a href>` / Next `Link` (not JS-only nav) | Server-rendered `Link` / `<a>` throughout site pages | ✅ |
| Promote important pages with internal links | Home → featured products/projects/categories; project → products; product → related products/projects | ✅ |
| Meaningful anchors | Product/project titles as link text | ✅ |

### Metadata / titles / descriptions

| Google guidance | DIY | Status |
| --- | --- | --- |
| Unique title + description per important page | Root + `(site)` layout template `%s \| Abilahome Electronics`; per-route `generateMetadata` / `metadata` | ✅ |
| `metadataBase` for absolute URLs | `siteUrl()` in `lib/seo.ts` — env or prod hard-fail / **`https://abilahome.com`** | ✅ |
| OG / Twitter cards | Root `app/layout.tsx` openGraph + twitter `summary_large_image` + `/og/abilahome-1200x630.png` | ✅ |
| Brand consistency in titles | `siteMeta().siteName` + layout template = Abilahome Electronics | ✅ |

### Structured data (ecommerce types)

Google-relevant types: `BreadcrumbList`, `Organization`, `LocalBusiness` (if physical store), `Product` (+ variants), `Review` (only real reviews), `VideoObject`.

| Type | DIY | Status |
| --- | --- | --- |
| `BreadcrumbList` | `lib/seo.ts` `breadcrumbJsonLd` + `components/breadcrumbs.tsx` on major pages | ✅ |
| `Product` + `Offer` | `productJsonLd` on product detail: name, description, image[], url, price (cents→string), `priceCurrency: "KES"`, `availability: InStock`, `seller` Organization | ✅ |
| Product extras | `brand`/`sku`/`gtin` omitted until real product fields exist (never invent) | ⏸️ data |
| `Organization` | `organizationJsonLd()` in root layout (name + url + `info@abilahome.com`; no fabricated NAP) | ✅ |
| `WebSite` + SearchAction | `websiteJsonLd()` → `/search?q=` | ✅ |
| `LocalBusiness` | Only if real store address/hours exist — do not fabricate | ⏸️ N/A until real NAP |
| `Review` / ratings | Never fake (DIY AGENTS §31/§45) | ✅ policy |
| Honest availability | Listed prices are final for the product; Offer uses `availability: InStock` (shop model) with stock/delivery confirmed on WhatsApp before contract — never fake checkout or fabricated stock | ✅ policy |

### Product data sharing (Merchant Center)

| Guidance | DIY | Status |
| --- | --- | --- |
| Structured data on product pages | Partial (see above) | ⚠️ |
| Merchant Center feed for Shopping tab | Not set up; optional for the shop | ⏸️ optional |
| Don't disable add-to-cart as fake stock control | Cart exists but never implies paid checkout (no online payment) — OK | ✅ |

### Pagination / incremental load

| Guidance | DIY | Status |
| --- | --- | --- |
| Sequential crawlable next links if paginated | Not paginated yet | ⏸️ |
| Prefer sitemap for large catalogs | Sitemap includes all active products/categories/projects | ✅ (835 products / 12 cats / 32 projects at seed) |
| Block filter/sort indexes | Projects filter noindexed; search noindexed | ✅ |

### Content quality (Google: useful content is the ultimate practice)

| Guidance | DIY | Status |
| --- | --- | --- |
| Thin / doorway / fake reviews forbidden | DIY AGENTS §22, §44–45 | ✅ policy |
| Projects must be real builds with products | `DiyProject` + `DiyProjectProduct` links | ✅ model |
| Guides pillar (AGENTS) | **Not built yet** — no `/guides` routes | ⏸️ future content |
| Brand email consistency | Contact + footer = `info@abilahome.com`; admin login placeholder `admin@abilahome.com` | ✅ |

### Images / performance / a11y (support SEO)

| Item | Status |
| --- | --- |
| Alt on product/project images | Present (`alt` fallback to product/project name) |
| H1 per page | Hero carousel renders `<h1>` for the first slide (subsequent slides `<h2>`); products, category, product detail, projects, project detail, about, contact, search have H1 |
| Server rendering of catalog pages | RSC: `/products` + category/product-detail/search/projects = `force-dynamic` (no ISR body); ISR only on `/` (60s) and `/sitemap.xml` (1h); `/assistant` + legal/cart/about = build-time static (`/quote` = 308 stub) |

---

## 2. Priority gaps (fix order)

1. ~~P0 Contact/footer email~~ — **done**: public contact uses **`info@abilahome.com`** (contact + footer); admin login placeholder `admin@abilahome.com`.
2. ~~P0 Organization JSON-LD~~ — **done** (`organizationJsonLd` on root layout).
3. ~~P1 Open Graph + Twitter~~ — **done** with branded `public/og/abilahome-1200x630.png` + `summary_large_image`.
4. ~~P1 Empty category noindex~~ — **done** in category `generateMetadata` when `products.length === 0`.
5. ~~P1 productJsonLd completeness~~ — **done** for availability/url/seller; `brand`/`sku` only when real product fields exist.
6. ~~P2 Home H1~~ — already present via hero carousel first-slide `<h1>`.
7. ~~P2 — Site URL~~ — **done**: `NEXT_PUBLIC_SITE_URL=https://abilahome.com`; `siteUrl()` never ships localhost in production (throws if env missing in prod build).
8. ~~P2 — Sitemap `lastModified`~~ — **done** from category/product/project `updatedAt`.
9. **P3 — Merchant Center** only if Shopping tab is a goal.
10. **P3 — Pagination** only if a single category page becomes too large; then unique URLs + sequential links.
11. **P3 — Guides pillar** content (AGENTS §25) — future content, not a technical blocker.
12. **Ops — GSC** verify + submit `https://abilahome.com/sitemap.xml` after deploy (external).
13. **Ops — OpenAI market confirmation** — **decision: we use `KE` + `KES` (user-confirmed 2026-12-12)**; feed sends `target_countries ["KE"]`, `store_country "KE"`, prices `"… KES"`. Spec note (not a code issue): OpenAI's standard upload "currently targets the US" / represents `US`/`CA`/`MX` "regardless of this column" until multi-market support is confirmed for the integration — confirm `KE`/`KES` acceptance + hosted-URL delivery during onboarding.

---

## 3. File map (touch points)

| Concern | Path |
| --- | --- |
| SEO helpers | `apps/diy/lib/seo.ts` (`siteUrl`, `absoluteUrl`, `siteMeta`, `breadcrumbJsonLd`, `organizationJsonLd`, `websiteJsonLd`, `productJsonLd`, `jsonLdScript`) |
| Root metadata | `apps/diy/app/layout.tsx` (metadataBase, OG/Twitter + image, Organization + WebSite LD) |
| OG image | `apps/diy/public/og/abilahome-1200x630.png` |
| Title template | `apps/diy/app/(site)/layout.tsx` |
| Sitemap | `apps/diy/app/sitemap.ts` |
| Robots | `apps/diy/app/robots.ts` |
| Product-feed mapper (JSONL + CSV) | `apps/diy/lib/feed.ts` |
| Product-feed routes | `apps/diy/app/feed/products.jsonl/route.ts`, `apps/diy/app/feed/products.csv/route.ts` |
| Breadcrumb UI + JSON-LD | `apps/diy/components/breadcrumbs.tsx` |
| Product detail + Product LD | `apps/diy/app/(site)/products/[category]/[slug]/page.tsx` |
| Category indexability | `apps/diy/app/(site)/products/[category]/page.tsx` |
| Projects filter noindex | `apps/diy/app/(site)/projects/page.tsx` |
| Search noindex | `apps/diy/app/(site)/search/page.tsx` |
| Cart noindex | `apps/diy/app/(site)/cart/page.tsx` (plus `/quote` redirect stub) |
| Brand contact leaks | `apps/diy/app/(site)/contact/page.tsx`, `apps/diy/components/footer.tsx` |
| Product/project SEO fields | Seed `seoTitle` / `seoDesc` in `packages/tijwa-db/src/seed-diy-data.ts` |

---

## 4. Invariants (never break)

1. Brand string **Abilahome Electronics** in titles, `siteName`, Organization name, visible copy.
2. Every **indexable** public page: unique title, description, **self-canonical**.
3. `/admin/**` blocked in robots.txt; no admin URLs in sitemap.
4. `/search` and `/cart` stay **noindex**; `/quote` permanently redirects (308) to `/cart`; filtered `/projects?category=` stays noindex.
5. Sitemap = static hubs + **active** categories + **active** products (with category slug) + **active** projects only.
6. Structured data only mirrors **visible, truthful** content — no fake reviews, fake stock, fake prices.
7. Internal navigation uses crawlable `Link`/`<a href>`, not click-handlers alone.
8. Order language only: prices final as listed, VAT shown in cart total; never *Buy Now* / *Pay Now* / online-payment wording (payment never happens online).
9. Do not expose DB ids in URLs or JSON-LD `url` fields.
10. After any change to routes/metadata/sitemap/LD: run the verification block below.

---

## 5. Verification (run after SEO-affecting changes)

```bash
# From repo root — DIY package scripts (adjust if names differ)
pnpm --filter @tijwa/diy typecheck 2>/dev/null || (cd apps/diy && pnpm typecheck)

# Static greps (rg may be unavailable — use grep)
grep -R "tijwawelders\|ABILA \|ODHERU\|Homes components" apps/diy --include='*.ts' --include='*.tsx' || true
grep -R "Abilahome Electronics" apps/diy/lib/seo.ts apps/diy/app/layout.tsx apps/diy/app/\(site\)/layout.tsx

# Ensure robots/sitemap/LD files still exist
test -f apps/diy/app/sitemap.ts && test -f apps/diy/app/robots.ts && echo OK
```

Manual / runtime checks (dev server + real `NEXT_PUBLIC_SITE_URL`):

1. `GET /robots.txt` → allows `/`, disallows `/admin`, lists sitemap; `GPTBot`/`ChatGPT-User`/`OAI-SearchBot` explicitly allowed.
2. `GET /sitemap.xml` → includes home, `/products`, category, product, project URLs; **excludes** `/admin`, `/search`, `/cart`, `/quote`.
3. `GET /feed/products.jsonl` → every line valid JSON, 7,912 rows (active ∧ `priceCents > 0`), 9 required fields + geo fields, `price` matches `^\d+\.\d{2} KES$`, all URLs absolute `https://`, unique `item_id`.
4. `GET /feed/products.csv` → same row count as JSONL, RFC 4180 parses back to the same `item_id` set.
5. View-source product page → one `Product` JSON-LD + `BreadcrumbList`; canonical = product URL.
6. View-source `/search` and `/cart` → `noindex`; `GET /quote` → **308** redirect to `/cart`.
7. Lighthouse / GSC URL inspection on one product + one project after deploy.
8. Optional: Rich Results Test or Schema.org validator on product JSON-LD.

---

## 6. Google doc index (re-fetch when rules unclear)

| Topic | URL |
| --- | --- |
| Ecommerce hub | https://developers.google.com/search/docs/specialty/ecommerce |
| Structured data types | .../ecommerce/include-structured-data-relevant-to-ecommerce |
| URL structure | .../ecommerce/designing-a-url-structure-for-ecommerce-sites |
| Site structure / links | .../ecommerce/help-google-understand-your-ecommerce-site-structure |
| Pagination | .../ecommerce/pagination-and-incremental-page-loading |
| Share product data / Merchant Center | .../ecommerce/share-your-product-data-with-google |
| Launch a new ecommerce site | .../ecommerce/how-to-launch-an-ecommerce-website |
| Product rich results | https://developers.google.com/search/docs/appearance/structured-data/product |
| Breadcrumb | https://developers.google.com/search/docs/appearance/structured-data/breadcrumb |
| Organization | https://developers.google.com/search/docs/appearance/structured-data/organization |

---

## 7. Related skills / docs

- **Generic standard (this checklist's parent):** `.agents/skills/ecommerce-seo/SKILL.md` —
  Google ecommerce guide in full (8 topics), publishable to other developers; this file is
  its DIY application/audit record
- DIY operating rules: `apps/diy/AGENTS.md` (SEO sections §27–31, §55)
- Schema/data: `apps/diy/SCHEMA.md`
- OpenAI Commerce product-feed spec: https://developers.openai.com/commerce/specs/file-upload/products (+ `/commerce/guides/submit-product-feeds`)
- Generic external-site SEO audit (GEO/AEO, DOCX reports): global skill `seo-geo-aeo` — **not** a substitute for this DIY compliance checklist
- Research platform routing: `agent-reach` skill (when fetching non-Google sources)

**Definition of done for SEO work on DIY:** checklist in §1 still accurate or updated in this file · gaps in §2 that the change touches are closed or explicitly deferred · §4 invariants hold · §5 verification run · `STATUS.md` snapshot updated in the same commit.
