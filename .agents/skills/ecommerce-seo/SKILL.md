---
name: ecommerce-seo
description: >
  Google-aligned ecommerce SEO skill for building and auditing online stores.
  Grounded in the full Google Search Central ecommerce guide (8 topics: surfaces,
  product data sharing / Merchant Center, structured data, site launch, reviews,
  URL structure, site structure & internal links, pagination). Use when creating
  or reviewing any ecommerce site, product/category pages, product schema,
  sitemaps, robots, faceted navigation, pagination, Merchant Center feeds,
  shopping SEO, or when asked whether a store is Google-friendly / indexable.
  Framework-agnostic (Next.js, Remix, Shopify, WooCommerce, static generators).
---

# Ecommerce SEO — Google Search Central compliance skill

**Authority:** Google Search Central ecommerce guide — https://developers.google.com/search/docs/specialty/ecommerce

**Rule:** the doc URLs in §11 are the source of truth. Prefer `webfetch` on them when
a rule is unclear or contested. **Never invent SEO rules from memory** when a doc URL
is listed. Supporting docs (structured-data references, SEO starter guide, JavaScript
SEO basics, faceted navigation) are listed in §11 too.

**Scope:** this skill is the *generic standard* for any ecommerce project. Per-site
audit status belongs in a project-specific companion skill (pattern: see
`diy-ecommerce-seo` in this repo — an app-specific checklist keyed to this standard).
This file stays brand- and stack-agnostic so it can be published to other developers.

**Layering:** shared crawl/index rules (robots.txt, sitemaps, canonicalization,
noindex / robots meta, redirects & status codes, crawlable links / JS SEO) have
their baseline authority in **`crawling-indexing`** (`.agents/skills/crawling-indexing/SKILL.md`)
— this skill covers only the ecommerce-specific delta and must not restate those
rules as its own.

---

## 0. How to use this skill

1. **Audit** — walk §1–§8 checklists against the site (or run the project companion
   skill if one exists); mark each row ✅ / ⚠️ / ⏸️ / ❌ with evidence (file path or URL).
2. **Fix** — prioritize: indexability blockers (robots/noindex/canonical/sitemap) →
   structured data → internal links → metadata → pagination → Merchant Center.
3. **Verify** — run §10 commands; every SEO-affecting change re-runs them.
4. **Record** — update the project companion skill / STATUS doc in the same change.

When building a new store, use §9 (launch) before the marketing push.

---

## 1. Where ecommerce content can appear (surfaces)

Google surfaces and what each one needs from you:

| Surface | What it shows | What you must provide |
| --- | --- | --- |
| Google Search (organic + product rich results) | Web pages, product snippets, breadcrumbs, reviews | Crawlable pages + `Product`/`BreadcrumbList`/`Review` structured data; sitemap |
| Google Images | Product images with annotations | Image SEO (descriptive filenames/alt, see Image best practices) + `Product` structured data image properties; or Merchant Center images |
| Google Lens | Visual product matches | Product details in **Merchant Center** (opted in to product listings) + image best practices |
| Google Shopping tab | Full product listings | **Merchant Center is mandatory** for this surface |
| Business Profile | Store knowledge panel (hours, NAP) | Claim Google Business Profile; link it to Merchant Center |
| Google Maps | Local product availability | Merchant Center with **inventory location data** (local inventory ads onboarding) |

**Content beyond products** (helps more surfaces + shopping-journey stages):
company story · seasonal/special offers · merchant product reviews (if you link
sellers for financial gain, paid-links rules apply) · customer product reviews ·
informative catalog + category descriptions · education (workshops/courses —
mark up with `Event` structured data) · live streams · clear return/shipping
policies (incl. shipping discounts based on order size) and visible
customer-service contact points.

**Checklist**

- [ ] Each surface you care about has its required data channel wired (table above).
- [ ] Non-product content (story, policies, contact) exists and is crawlable.
- [ ] Policies (returns, shipping, support contact) are on-site and linked, not only in feeds.

---

## 2. Share your product data with Google

Two complementary channels — use **both** when possible:

1. **Structured data on product pages** (on-page JSON-LD):
   - Not required to appear in Search, but enables Product rich results and improves
     Google's accuracy on price/discount/shipping (also helps Merchant Center
     site-vs-feed verification).
   - To stop Google using a block of page content for snippets, use the
     `data-nosnippet` attribute on that HTML element.
2. **Google Merchant Center feed**:
   - Mandatory for Shopping tab; enhances other surfaces.
   - Small / infrequent sites → **automated (crawl-based) feed** from web content
     (structured data improves extraction accuracy).
   - Large / frequently changing sites → periodic **feed file uploads** (daily/hourly
     control) or the **Content API** (immediate updates — ideal for stock changes).
   - Feeds can also carry data that is *not* on the website (e.g. store-level
      inventory).
   - Feed files raise confidence Google knows **all** products — web crawling
      is not guaranteed to find every product on the site.

**Data consistency:** when site and feed disagree (price/stock lag), tell Merchant
Center to **auto-update its copy from the website** on discrepancy — lag conflicts
are a common cause of disapprovals.

**Checklist**

- [ ] Product pages expose complete, truthful structured data (§3).
- [ ] A Merchant Center feed exists if Shopping tab / Lens / Maps are goals; update
      cadence matches change frequency (file upload vs Content API vs crawl-based).
- [ ] Site ↔ feed price/stock sync policy configured (auto-update from site).
- [ ] Feed rows that are unavailable use proper `availability` / `excluded_destination`
      rather than disappearing silently.

---

## 3. Structured data (ecommerce types)

Types that matter for stores (references in §11):

| Type | On which pages | Notes |
| --- | --- | --- |
| `BreadcrumbList` | Category, product, project/content detail | Mirrors visible breadcrumb; hierarchy Google can show in results |
| `Organization` | Site-wide (layout) | Name, logo, url, contact; business identifiers; return policy for the business as a whole. **No fabricated NAP** |
| `LocalBusiness` | Site-wide or store pages | Only with a real physical store (address, hours). Register the business (Google Business Profile) + store locations/codes for Merchant Center |
| `Product` (+ `ProductGroup` for variants) | Every product detail page | See required/recommended properties below |
| `Review` / rating snippets | Pages with **genuine** reviews only | Merchant/product reviews and customer reviews; never fabricated (spam policy) |
| `VideoObject` | Pages primarily about a video (product demo, livestream) | Prerecorded videos and livestreams |

**Platforms:** many CMS / ecommerce platforms ship extensions or plugins that
emit these types — enable them, then validate; do not hand-roll what a platform
already produces correctly.

**`Product` property discipline:**

- Required for rich results: `name`, `image` (or images), `description`, and an
  `offers` object with `price`, `priceCurrency`, `availability` (+ `url` recommended;
  `itemCondition` recommended). Aggregate `aggregateRating`/`review` **only** when
  real review data exists on the page.
- `brand`, `sku`, `gtin`/`mpn`: add **only when the real product fields exist** —
  Google treats them as conditionally required for listing products, but **never
  invent values** (a wrong GTIN is worse than none; leave out until data is real).
- `offers.availability` must mirror **visible truth** on the page (InStock /
  OutOfStock / PreOrder / BackOrder / Discontinued — schema.org URIs).
- Price in the structured data must match the price shown on the page, including
  currency and any stated tax/VAT treatment.

**Honesty invariants (never break):**

1. Structured data only mirrors **visible, truthful** page content.
2. No fake reviews, fake ratings, fake stock, fake prices, fake scarcity.
3. No checkout/price markup that the page does not actually present.
4. Variant pages: canonical to the base product URL when variants use query
   params (see §6).

**Checklist**

- [ ] Every indexable product page has one valid `Product` JSON-LD (validate with
      Rich Results Test / Schema.org validator — §10).
- [ ] `BreadcrumbList` on category + product (+ other hierarchy pages).
- [ ] `Organization` site-wide; `WebSite` + SearchAction if site search exists.
- [ ] `LocalBusiness` only with real store data.
- [ ] `Review` markup only where genuine reviews render on the page.
- [ ] Offer availability/price/sku match the visible page exactly.

---

## 4. Launch a new ecommerce website

**Registration steps (do in order):**

1. Verify site ownership in Google Search Console.
2. Ask Google to index: few URLs → URL Inspection tool; many URLs → **submit a
   sitemap**.
3. Track indexing in the **Page Indexing** report. (Merchant Center may
   cross-check against the Search index — site must be indexed and products
   purchasable to avoid false verification warnings.)
4. Physical store → establish business details (Google Business Profile).
5. Sign up for **Google Merchant Center** (required for Shopping tab; may unlock
   image product badges, etc.).

**Launch strategies:**

| Strategy | Idea | Pros | Cons |
| --- | --- | --- | --- |
| Grand reveal | Site hidden (e.g. password) until launch day; testers can still visit | Nothing leaks pre-campaign | Slowest to gain Search/Shopping visibility |
| Home page launch | Only home page public/indexed first; verify ownership in advance, placeholder ("coming soon") for the rest | Registers the domain early; store name findable | Products invisible until full launch |
| Launch without availability | Full site live, products marked out of stock; official launch date shown on every page | Everything indexed immediately | Shoppers can't buy — must say so clearly. **Caution: do NOT disable add-to-cart as a way to block purchases** — Google may use add-to-cart to verify final price incl. tax/shipping; use `excluded_destination` in the feed instead |
| Soft launch | Full site live early; marketing event later | Simple; real-user testing at low traffic | May be discovered/shared before planned launch |

**Checklist**

- [ ] Ownership verified + sitemap submitted + Page Indexing monitored.
- [ ] Merchant Center signed up if Shopping surfaces are goals.
- [ ] Chosen launch strategy documented; out-of-stock pre-launch uses feed
      `excluded_destination`, **not** a broken/disabled cart.
- [ ] Business Profile established for physical stores.

---

## 5. High-quality reviews

If the site publishes reviews (merchant expert reviews, blogger opinions,
editorial reviews, or customer reviews), Google's quality guidance:

- Evaluate from a **user's perspective**; show expertise about the subject.
- Provide **evidence** (own visuals, audio, links to experience).
- Share **quantitative measurements** across performance categories.
- Explain **what sets it apart from competitors**; cover comparable alternatives
  and best-use cases.
- Discuss **benefits and drawbacks** from original research; how the product
  evolved across models/releases.
- Focus on the **decision-making factors** that matter (from experience).
- Describe key **design choices** and their effect beyond marketing copy.
- Link to useful resources; consider linking **multiple sellers**.
- When something is "best overall / best for X", **say why with first-hand
  evidence**.
- Ranked lists must have enough standalone value even if deep-dive reviews exist.
- **Quality and originality over length** — Google explicitly says not to pad
  reviews; substance matters more than word count.
- **Affiliate links:** allowed, but thin affiliate pages (little original content
  around the links) violate spam policies.
- **Never fabricate reviews or ratings** — that is spam; markup must match real
  on-page review content.

---

## 6. URL structure

**Why it matters:** bad URLs cause missed content (fragments), duplicate crawls
(same content, different URLs), and "infinite" sites (timestamps/session values).

**Platform note:** if you build on a hosted ecommerce platform, it has most
likely already solved these issues — verify rather than redesign.

**General**

- [ ] Minimize alternative URLs for the same content.
- [ ] Consistent casing when the server treats case insensitively.
- [ ] Descriptive path words, not opaque ids: `/product/black-t-shirt-with-a-white-collar`
      not `/product/3243` (keep DB ids out of public URLs).
- [ ] Each paginated page has a **unique URL** (§8).
- [ ] No content hidden behind `#fragments` (Google ignores fragments —
      `/p/t-shirt#black` and `#white` are the same page to Google).

**Query parameters**

- [ ] Use `?key=value`, never bare `?value` (`?page=2` not `?2`).
- [ ] Never repeat a param name (`?type=a&type=b` → one value may be ignored).
- [ ] No temporary/user-relative values in URLs you want indexed: session ids,
      tracking codes, `location=nearby`, `time=last-week`, live timestamps.
      Use persistent values (`?location=UK`).

**Product variants**

- [ ] Each variant identifiable by its own URL: path segment (`/t-shirt/green`)
      or query param (`/t-shirt?color=green`).
- [ ] When params identify variants, the **param-omitted URL is canonical**
      (`/t-shirt` canonical for `/t-shirt?color=green`).

**URLs in content**

- [ ] Same URL across internal links, sitemap, and `<link rel="canonical">`
      (pick one form of `?page=1` or bare and use it everywhere).
- [ ] **Self-referencing canonical** on every indexable page; those URLs are the
      ones in the sitemap.
- [ ] Real `<a href>` links — not JS click-handlers (Googlebot may not run them).
- [ ] Meaningful anchor text (product title), never "click here".
- [ ] Empty categories: `noindex` (or 404 if the site auto-removes them from
      browse/search).

---

## 7. Site structure & internal links

Google infers importance from **linkage**, not URL shape.

- [ ] Crawl path exists: **menu → category pages → sub-category pages → all
      product pages**.
- [ ] Category pages link to **every product** in the category that you want
      indexed. Googlebot does **not** type into search boxes — products reachable
      only via site search may never be crawled. If linking all is impossible,
      use a **sitemap** and/or **Merchant Center feed** as the safety net.
- [ ] All navigation links are `<a href>` (or framework `<Link>` that renders
      anchors) — never JS events on non-anchor elements.
- [ ] Important pages (best sellers, key categories) get **more internal links**
      (home page, content, newsletters) to signal relative importance.
- [ ] Structured data (breadcrumbs, Organization) reinforces the structure.
- [ ] Ultimate practice: **useful, interesting content** that serves users —
      thin/template-only category copy is the long-term ranking limiter.

**Faceted navigation / filters:** filter and sort variants of the same list are
duplicate-content magnets. Block unwanted variants from indexing with `noindex`
(and/or robots.txt patterns for crawl control). See §11 faceted-nav doc.

---

## 8. Pagination, incremental page loading

**Why incremental loading:** faster first paint, less network traffic (important
on mobile), lighter backend queries, and fewer long-list resource-limit failures.

**Patterns and trade-offs:**

| Pattern | Pros | Cons |
| --- | --- | --- |
| Pagination (next/prev/page numbers) | Shows result size and position | More controls; content split across pages |
| Load more (button) | Single page; can show total count near the button | Very large result sets all land on one page |
| Infinite scroll | Intuitive — just keep scrolling | Scroll fatigue; unclear result size; large sets only |

The SEO rule is identical for all three: **every item must be reachable through
crawlable `<a href>` URLs** (sequential pages, sitemap, and/or feed).

**How Google crawls them:** Google generally crawls URLs in `href` attributes of
`<a>` elements. It does **not** click buttons or trigger user-action JS. Content
loaded only after a click/scroll is not guaranteed to be discovered — compensate
with sequential links, sitemap, or Merchant Center feed.

**Pagination best practices**

- [ ] Each page links to the **next** page via `<a href>`; consider linking every
      page back to **page 1** (hints the collection's best landing page).
- [ ] **Unique URL per page** (e.g. `?page=n`); treat paginated pages as separate
      pages — each with its own canonical (**do not** canonical page 2+ to page 1).
- [ ] No `#page-2` fragment page links (fragments are ignored).
- [ ] Same title/description across a sequence is OK (Google recognizes
      sequences); distinct titles are not required.
- [ ] `<link rel="next/prev">` is no longer used by Google (other engines may).
- [ ] Filters/sorts: `noindex` the variants (or robots.txt-disallow the patterns);
      keep only the clean paginated sequence indexable.
- [ ] Optional: preload/prefetch hints for the next page.

**Load more / infinite scroll:** fine for UX if **all** content is also reachable
via crawlable URLs (sequential pages and/or sitemap). Never let the only path to
products be a scroll or button.

**Checklist**

- [ ] Catalog size vs page weight: if one page renders too many products, switch
      to real pagination with sequential anchors — or keep full SSR sets and
      verify the page stays within host limits.
- [ ] Filter/sort/query variants noindexed.
- [ ] Sitemap (and feed) guarantee discovery of everything.

---

## 9. New-store launch checklist (condensed)

Crawl/index baseline rules behind these rows (robots, sitemap contents, noindex,
canonicals, status codes) live in `crawling-indexing` §2–§7 — verify there.

```
[ ] Ownership verified (Search Console)
[ ] robots.txt: allow public, disallow admin/private, sitemap declared
[ ] sitemap.xml: indexable URLs only (no noindex/redirect/internal pages)
[ ] Self-canonical + unique title/description on every indexable page
[ ] Product JSON-LD valid; breadcrumbs; Organization; site search SearchAction
[ ] Category → all products linked; crawl path from home
[ ] Filters/sorts/search/cart/checkout noindexed
[ ] Pagination (if any): sequential <a href>, unique URLs, own canonicals
[ ] Merchant Center feed configured (if Shopping goals) + site↔feed sync
[ ] Policies (returns/shipping/support) published and linked
[ ] Launch strategy chosen; pre-launch stock uses feed excluded_destination,
    cart stays functional
[ ] Page Indexing report monitored post-launch
```

---

## 10. Verification (run after any SEO-affecting change)

Adapt paths to the project; all checks are stack-agnostic.

```bash
BASE=https://example.com   # or http://localhost:3000

# robots + sitemap reachable and sane
curl -s $BASE/robots.txt
curl -s $BASE/sitemap.xml | head
# sitemap must NOT contain noindex/redirect/internal URLs.
# path-boundary match: bare 'cart' would false-positive on slugs like .../ceramic-cartridge
curl -s $BASE/sitemap.xml | grep -Ei '/(admin|search|cart|checkout|login)([/?<]|$)' && echo FAIL || echo OK

# key pages return 200; non-public ones are noindex or redirect
for p in / /products /cart /search; do
  printf '%s ' "$p"; curl -s -o /dev/null -w '%{http_code}\n' "$BASE$p"
done

# view-source checks (fetch HTML, not the SPA shell)
curl -s $BASE/products/some-sku | grep -o 'rel="canonical" href="[^"]*"'
curl -s $BASE/products/some-sku | grep -c '"@type":"Product"'     # expect 1
curl -s $BASE/search | grep -o 'name="robots" content="[^"]*"'    # expect noindex
curl -s $BASE/cart    | grep -o 'name="robots" content="[^"]*"'   # expect noindex
```

Runtime / tooling checks:

1. **Rich Results Test** or Schema.org validator on one product URL (and one
   variant page if variants exist).
2. Search Console **URL Inspection** on a product + a category after deploy;
   **Page Indexing** report for coverage surprises.
3. Crawl test: from the home page, can a crawler reach every product with plain
   `<a href>` clicks (no search box, no JS-only nav)?
4. Grep the codebase for regressions: `noindex` on public pages, missing
   canonical, `Buy Now`-style claims that contradict visible pricing policy
   (project-specific wording rules live in the project skill).
5. Feed validation (if Merchant Center or a hosted feed exists): row counts,
   price format, absolute https URLs, unique ids, availability enum.

**Definition of done:** every applicable §1–§8 checklist row is ✅ or explicitly
deferred with a reason in the project companion skill/STATUS; §10 verification
run and results recorded.

---

## 11. Google doc index (re-fetch when rules are unclear)

**Core guide (the 8 topics):**

| Topic | URL |
| --- | --- |
| Ecommerce hub (start here) | https://developers.google.com/search/docs/specialty/ecommerce |
| Where content can appear | https://developers.google.com/search/docs/specialty/ecommerce/where-ecommerce-data-can-appear-on-google |
| Share product data / Merchant Center | https://developers.google.com/search/docs/specialty/ecommerce/share-your-product-data-with-google |
| Structured data for ecommerce | https://developers.google.com/search/docs/specialty/ecommerce/include-structured-data-relevant-to-ecommerce |
| Launch a new ecommerce site | https://developers.google.com/search/docs/specialty/ecommerce/how-to-launch-an-ecommerce-website |
| High-quality reviews | https://developers.google.com/search/docs/specialty/ecommerce/write-high-quality-reviews |
| URL structure | https://developers.google.com/search/docs/specialty/ecommerce/designing-a-url-structure-for-ecommerce-sites |
| Site structure / internal links | https://developers.google.com/search/docs/specialty/ecommerce/help-google-understand-your-ecommerce-site-structure |
| Pagination / incremental loading | https://developers.google.com/search/docs/specialty/ecommerce/pagination-and-incremental-page-loading |

**Supporting docs linked from the guide (all URLs verified 200, 2026-12-14):**

| Topic | URL |
| --- | --- |
| Product structured data | https://developers.google.com/search/docs/appearance/structured-data/product |
| Product variants | https://developers.google.com/search/docs/appearance/structured-data/product-variants |
| Breadcrumb | https://developers.google.com/search/docs/appearance/structured-data/breadcrumb |
| Organization | https://developers.google.com/search/docs/appearance/structured-data/organization |
| LocalBusiness | https://developers.google.com/search/docs/appearance/structured-data/local-business |
| Review snippet | https://developers.google.com/search/docs/appearance/structured-data/review-snippet |
| VideoObject | https://developers.google.com/search/docs/appearance/structured-data/video |
| Event (education/workshops) | https://developers.google.com/search/docs/appearance/structured-data/event |
| Structured data intro | https://developers.google.com/search/docs/guides/intro-structured-data |
| Structured data search gallery | https://developers.google.com/search/docs/appearance/structured-data/search-gallery |
| SEO starter guide (basics) | https://developers.google.com/search/docs/fundamentals/seo-starter-guide |
| How Search works | https://developers.google.com/search/docs/fundamentals/how-search-works |
| Google Images best practices | https://developers.google.com/search/docs/appearance/google-images |
| Establish business details | https://developers.google.com/search/docs/appearance/establish-business-details |
| JavaScript SEO basics | https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics |
| Lazy loading / infinite scroll | https://developers.google.com/search/docs/crawling-indexing/javascript/lazy-loading |
| Faceted navigation crawling | https://developers.google.com/search/docs/crawling-indexing/crawling-managing-faceted-navigation |
| Robots meta tag (noindex, data-nosnippet) | https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag |
| Block indexing (noindex variants) | https://developers.google.com/search/docs/crawling-indexing/block-indexing |
| Consolidate duplicate URLs (canonical) | https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls |
| Sitemaps | https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview |
| Ask Google to recrawl | https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl |
| Paid links policy | https://developers.google.com/search/docs/advanced/guidelines/paid-links |
| Spam policies (thin affiliate) | https://developers.google.com/search/docs/essentials/spam-policies |
| Deals best practices (blog) | https://developers.google.com/search/blog/2021/07/deals-best-practices |
| Customer support (blog) | https://developers.google.com/search/blog/2021/07/customer-support |
| Resource hints (preload/prefetch) | https://web.dev/learn/performance/resource-hints |
| Schema.org vocabulary | https://schema.org/ |
| Search Console: verify ownership | https://support.google.com/webmasters/answer/9008080 |
| Search Console: URL Inspection | https://support.google.com/webmasters/answer/9012289 |
| Search Console: Page Indexing | https://support.google.com/webmasters/answer/7440203 |
| Merchant Center sign-up | https://support.google.com/merchants/answer/188924 |
| Merchant Center product guidelines | https://support.google.com/merchants/answer/6363310 |
| MC: structured data setup | https://support.google.com/merchants/answer/7331077 |
| MC: excluded_destination | https://support.google.com/merchants/answer/6324486 |
| MC: auto-update from site | https://support.google.com/merchants/answer/3246284 |
| MC: automated (crawl-based) feed | https://support.google.com/merchants/answer/7538732 |
| MC: feed file upload | https://support.google.com/merchants/answer/188477 |
| MC: feed from sitemap/site crawl | https://support.google.com/merchants/answer/7439058 |
| MC: opt in to product listings | https://support.google.com/merchants/answer/9455788 |
| MC: link Business Profile + MC | https://support.google.com/merchants/answer/7454171 |
| MC: local inventory ads onboarding | https://support.google.com/merchants/answer/7023001 |
| MC: canonical_link for variants | https://support.google.com/merchants/answer/9340054 |
| MC Content API quickstart | https://developers.google.com/shopping-content/guides/quickstart |
| Store locations & store codes (GBP help) | https://support.google.com/business/answer/4542487 |
| Google Business Profile | https://www.google.com/business/ |

---

## 12. Red flags — never do these

- ❌ Fabricated reviews, ratings, stock, prices, or scarcity in content **or**
  structured data.
- ❌ Disabling/breaking add-to-cart (or checkout) to stop purchases during a
  pre-launch — use feed `excluded_destination` instead; Google may use add-to-cart
  to verify final prices.
- ❌ JS-only navigation (click handlers / buttons as the only path to pages).
- ❌ Content or pagination behind `#fragment` URLs.
- ❌ Indexing filter/sort/search/param variants of the same list.
- ❌ Opaque id-only URLs, session ids, or timestamps in URLs you want indexed.
- ❌ Category pages that don't link their products, with no sitemap/feed backup.
- ❌ Canonicalizing page 2+ of a sequence to page 1.
- ❌ Sitemap entries for noindex, redirect, login, or internal pages.
- ❌ Fake NAP (name/address/phone) or `LocalBusiness` without a real store.
- ❌ Thin affiliate / doorway pages around product links.

---

## 13. Related skills / patterns

- **Baseline crawl/index authority:** `.agents/skills/crawling-indexing/SKILL.md`
  — the generic Google Crawling & Indexing standard for ANY site (URL structure,
  sitemaps, robots.txt, canonicals, noindex, redirects, crawler management).
  This skill defers to it for all shared rules; keep the delta ecommerce-only.
- **Project companion skill:** copy this file's checklist structure into a
  per-site skill (example in this repo: `.agents/skills/diy-ecommerce-seo/SKILL.md`)
  that records live status, file paths, and app-specific wording rules; link back
  here as the authority.
- **External-site audits** (GEO/AEO, third-party URLs, report generation): use a
  dedicated audit skill (e.g. global `seo-geo-aeo`) — it does not replace this
  build/compliance standard.
- **Non-Google product feeds** (e.g. OpenAI/ChatGPT Commerce): separate spec —
  do not mix its field requirements into Merchant Center guidance.

**Definition of done for ecommerce SEO work:** applicable checklists above are
✅ or explicitly deferred in the project companion skill · §10 verification run ·
project STATUS snapshot updated in the same commit.
