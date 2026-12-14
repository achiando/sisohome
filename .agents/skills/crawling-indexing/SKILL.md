---
name: crawling-indexing
description: >
  Google-aligned baseline for crawling and indexing on ANY website. Grounded in
  the full Google Search Central Crawling & Indexing topic tree (URL structure,
  sitemaps, robots.txt, canonicalization, robots meta / noindex / X-Robots-Tag,
  crawlable links, JavaScript SEO, HTTP status codes and redirects, crawler
  management, mobile-first indexing, file types, page metadata, removals, site
  moves, A/B testing, pausing a site). Use when creating or reviewing any site's
  indexability, robots rules, canonicals, sitemaps, redirects, noindex policy,
  or when asked whether a site is crawlable / indexable / Google-friendly.
  Stack-agnostic (Next.js, Remix, WordPress, Shopify, static generators).
  Ecommerce-specific rules live in the ecommerce-seo skill; per-site status
  lives in the project's companion skill.
---

# Crawling & Indexing — Google Search Central baseline skill

**Authority:** Google Search Central Crawling & Indexing —
https://developers.google.com/search/docs/crawling-indexing

**Rule:** the doc URLs in §14 are the source of truth. Prefer `webfetch` on them
when a rule is unclear or contested. **Never invent SEO rules from memory** when
a doc URL is listed.

**Scope:** this skill is the *baseline standard for any site* — brand- and
stack-agnostic so it can be published to other developers. It does **not**
cover ecommerce/product surfaces (see `ecommerce-seo`), international/hreflang,
or structured-data details beyond what affects crawl/index. Per-site audit
status belongs in a project-specific companion skill (pattern: see
`diy-ecommerce-seo` in this repo). Global audit/report tools (e.g.
`seo-geo-aeo`) fetch a live URL and report — they do not replace this
build/compliance standard.

Layering: **this skill (baseline, any site)** → `ecommerce-seo` (ecommerce
specialty, points down here for shared rules) → project companion
(e.g. `diy-ecommerce-seo`, per-site status only).

---

## 0. How to use this skill

1. **Audit** — walk §1–§11 checklists against the site (or run the project
   companion skill if one exists); mark each row ✅ / ⚠️ / ⏸️ / ❌ with
   evidence (file path or URL).
2. **Fix** — prioritize: indexability blockers (robots.txt, noindex,
   canonical, status codes) → crawlable links / JS rendering → sitemap →
   metadata → crawler management.
3. **Verify** — run §12 commands; every SEO-affecting change re-runs them.
4. **Record** — update the project companion skill / STATUS doc in the same
   change.

---

## 1. URL structure

URLs should be constructed logically and be intelligible to humans.

- Follow IETF STD 66 / RFC 3986: valid, absolute, percent-encoded as needed.
- Prefer `https`, one canonical host (`www` or bare — pick one, redirect the
  other), consistent trailing-slash policy.
- Readable path segments separated by hyphens (`/red-wine-glasses/`); avoid
  opaque id-only paths, session ids, timestamps in URLs you want indexed.
- Query parameters with `=` / `&` are fine (`?color=red&size=l`) but every
  crawlable variant multiplies crawl load — decide which params are
  index-worthy (see §8) and canonicalize/noindex the rest (§4, §5).
- **No `#fragment` for content Google must index** — fragments are not sent to
  the server and fragment URLs are generally not indexable.

**Checklist**

- [ ] One scheme + host + trailing-slash policy; others 301 to it (§7).
- [ ] Paths are human-readable; no session ids/timestamps in indexable URLs.
- [ ] Indexable content reachable without `#fragment`.
- [ ] Parameter policy: which params create crawlable variants, and how each
      variant is canonicalized or noindexed.

---

## 2. Sitemaps

A sitemap is a **discovery aid**, not an indexing requirement — pages that are
well-linked from within the site don't need a sitemap to be found. Use one
anyway: it surfaces new/updated URLs, lists crawlable URLs in one place, and
is the right lever for bulk recrawl requests (§8).

- XML sitemap (or sitemap index for large sites) declared in `robots.txt`
  (`Sitemap: https://example.com/sitemap.xml`) and in Search Console.
- **Only indexable, canonical, 200-status URLs belong in a sitemap** — never
  noindex, redirecting, login, internal, or `robots.txt`-disallowed URLs.
- Absolute `https` URLs, lastmod accurate (or omitted — don't fake it).
- Google doesn't require `lastmod`/`changefreq`/`priority` accuracy signals;
  garbage values are ignored or hurt trust.

**Checklist**

- [ ] Sitemap reachable at a stable URL, declared in robots.txt + Search Console.
- [ ] Every entry: 200, indexable, self-canonical (or the intended canonical).
- [ ] No admin/search/cart/checkout/login/filter/sort URLs inside it.
- [ ] New important pages appear in the sitemap the day they launch.

---

## 3. robots.txt

Source: https://developers.google.com/search/docs/crawling-indexing/robots/intro
and `.../robots/robots_txt`.

**robots.txt controls *crawling*, not *indexing*.** A disallowed URL may still
appear in Search (URL without snippet). To keep a page out of the index, use
`noindex` (§5) — which requires the page to be crawlable so the tag can be
read.

- Lives at the **top-level directory of the host** (`https://example.com/robots.txt`),
  UTF-8 plain text, max **500 KiB** (content beyond that is ignored).
- Rules apply only to that host + protocol + port.
- Supported fields: `User-agent`, `Allow`, `Disallow`, `Sitemap`. **Google does
  not support `Crawl-delay` or `Host`.**
- **Most-specific matching user-agent group wins**; group order in the file is
  irrelevant. `*` group is not merged with specific groups.
- Wildcards: `*` (0+ characters), `$` (end of URL). Paths are case-sensitive,
  start with `/`.
- Conflicting rules → **least restrictive** (longest matching path wins, ties
  go to `Allow`).
- Error handling: `4xx` (except `429`) = treated as no robots.txt (crawl
  unrestricted); `5xx`/`429` = stop crawling, retry, use last good copy up to
  ~30 days; never return `503` for robots.txt itself (blocks all crawling).
- Google caches robots.txt ~24h (longer on errors).

**Checklist**

- [ ] robots.txt returns 200 at the host root; `Sitemap:` line present.
- [ ] Public content allowed; admin/private/parameter junk disallowed — but
      pages kept out of the index also carry `noindex` (§5).
- [ ] CSS/JS assets not disallowed (needed for rendering).
- [ ] No `Crawl-delay`/`Host` lines; file under 500 KiB; UTF-8.

---

## 4. Canonicalization (duplicate URLs)

Source: https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls

When multiple URLs serve the same content, Google picks one **canonical** URL
and groups the rest. You can influence the pick:

**Signal strength (strongest first, signals stack):**

1. **Redirect** — 301/302 variants to the canonical URL (§7).
2. **`<link rel="canonical">`** — on each duplicate, pointing at the canonical.
   A *hint*, not a directive; Google may choose another URL.
3. **Sitemap** — listing only canonical URLs.

Rules of thumb:

- Every indexable page has a self-canonical unless it *is* a deliberate
  duplicate (then canonical → the preferred URL).
- Canonicalize parameter/sort/filter variants of the same list to the clean
  URL — or noindex them (§5); don't do neither.
- Cross-domain canonicals are allowed (same content hosted elsewhere).
- `rel=canonical` in `<head>` (or HTTP header for non-HTML); valid target must
  be crawlable and return 200 — don't canonicalize to a redirect or noindex
  page.
- **Never canonicalize page 2+ of a sequence to page 1** (pagination keeps its
  own canonicals).

**Checklist**

- [ ] Every indexable page self-canonicals (or points at its intended master).
- [ ] Duplicates (params, trailing slash, http, www) 301 or canonical to one URL.
- [ ] Canonical targets are 200, indexable, crawlable.
- [ ] Sitemap lists only canonical URLs (consistent with §2, §4).

---

## 5. Robots meta tag, noindex, data-nosnippet, X-Robots-Tag

Sources: `robots-meta-tag`, `block-indexing`, `special-tags`.

**Indexing directives** (HTML `<meta name="robots">` or `X-Robots-Tag` HTTP
header for non-HTML assets):

| Directive | Effect |
| --- | --- |
| `noindex` | Page must not appear in Google Search results |
| `none` | Equivalent to `noindex, nofollow` |
| `follow` / `nofollow` | (Legacy) link-following hint |
| `noimageindex` | Images on this page must not be indexed |
| `indexifembedded` | Allows indexing when embedded via iframe/etc., despite `noindex` on host (rare) |
| `notranslate` | Don't offer translation of this page |
| `unavailable_after: [date]` | Drop from index after the date |

**Presentation directives** (how the snippet looks — do *not* remove a page
from the index):

- `data-nosnippet` (HTML attribute or `X-Robots-Tag`) — hide text/area from
  snippets.
- `max-snippet:[n]`, `max-image-preview:[none|standard|large]`,
  `max-video-preview:[n]` — cap snippet length/preview size.

Details:

- Directives are **page-level**: apply per URL. Googlebot and `googlebot-news`
  can be targeted by name (`<meta name="googlebot" content="noindex">`);
  other Google properties use their own names — a generic `robots` meta applies
  to Google Search.
- **Conflicting directives → the most restrictive wins.**
- `noindex` requires the page to be **crawlable**: a `robots.txt` disallow
  prevents Google from ever seeing the noindex → URL may remain indexed
  (without snippet). Never combine "must stay out of index" with
  `Disallow` — allow crawl + `noindex` instead.
- Non-HTML (images, PDFs): use the `X-Robots-Tag` HTTP response header
  (`X-Robots-Tag: noindex`).
- `noindex` on mobile and desktop must match (mobile-first indexing — §9).

**Checklist**

- [ ] Internal/utility pages (search, cart, checkout, login, admin, filters)
      carry `noindex` **and** are not robots.txt-disallowed.
- [ ] Public pages do **not** carry `noindex`.
- [ ] `X-Robots-Tag` set on non-HTML assets that must stay out of the index.
- [ ] No conflicting directives (e.g. `noindex` + `indexifembedded` without intent).

---

## 6. Crawlable links + JavaScript SEO

Sources: `links-crawlable`, `javascript/javascript-seo-basics`.

**Links:** Google discovers pages through **`<a href>` (and equivalent
crawlable anchors)**. Click handlers, buttons, `onclick`, or URLs only present
after user interaction are not crawlable paths.

- Every important page must be reachable by plain HTML links starting from the
  homepage (crawl depth reasonable; category → items linked both ways).
- Links must be real `href` values (no `javascript:void(0)` navigation).

**JavaScript rendering pipeline:** Googlebot **crawls → renders → indexes**.
During rendering it executes JS; content that appears only after JS runs can
still be indexed — but with caveats:

- **`noindex` in a JS-injected tag may never be seen** if the page isn't
  rendered — server-render (SSR/prerender) anything indexability-critical.
- Use the History API (`pushState`) for client-side navigation; keep real
  URLs that return 200 on full page load (soft-404/SPA pitfalls: never serve
  the same 200 shell for every route without proper SSR/metadata).
- Don't lazy-load primary content on user interaction (swipe/click/type) —
  Google won't perform those interactions (also mobile rule, §9).
- Same content must exist in the initial HTML or be reliably rendered before
  indexing decisions.

**Checklist**

- [ ] Every indexable page reachable via plain `<a href>` from home.
- [ ] No JS-only navigation as the sole path to content.
- [ ] Indexability-critical tags (canonical, noindex, title) present in server
      HTML — not injected only by client JS.
- [ ] Full page load of any URL returns its real content + 200 (no blanket
      SPA shell soft-404s).

---

## 7. HTTP status codes, redirects, network errors

Sources: `http-network-errors`, `301-redirects`.

| Status | Effect on Google |
| --- | --- |
| `200` | Indexable (subject to meta/canonical) |
| `200` with "not found" body | **Soft 404** — Google may treat as error; fix with real `404`/`410` or redirect |
| `301` | Permanent — Google drops the old URL, transfers signals to target. Use for real permanence (domain moves, merging duplicates) |
| `302` / `307` | Temporary — keep original URL in index, follow target temporarily. Use for A/B tests (§11), short-lived states |
| `401`/`403`/`404`/`410` | Drop from index (`410` faster than `404`) |
| `429`/`5xx` | Temporary; prolonged = deindexing risk. `503` + `Retry-After` for planned downtime |
| Redirect chains | Chained/looping redirects waste crawl budget; **one hop** to the final 200 |

- Redirects are also the **strongest canonical signal** (§4): duplicate →
  canonical via 301 when the URL itself should not stay indexed.
- DNS/network failures: Google retries, but persistent failures drop pages.
- Don't serve `404`/`403` for content that exists; don't soft-404.

**Checklist**

- [ ] All indexable URLs return direct `200` (no redirect chains >1 hop).
- [ ] Gone content → `404`/`410`, not soft-404 `200` shells.
- [ ] `301` only for truly permanent moves; `302` for temporary (tests).
- [ ] Redirect targets themselves return `200` and are canonical-clean.

---

## 8. Crawler management (faceted nav, crawl budget, recrawl)

Sources: `crawling-managing-faceted-navigation`,
`large-site-managing-crawl-budget`, `overview-google-crawlers`,
`ask-google-to-recrawl`.

**Faceted navigation** (filters/sorts/combos): every combination can be a new
URL → thousands of near-duplicates → **overcrawling**, diluted signals, slower
discovery of real pages.

- Decide per parameter: index-worthy combos get their own URL + canonical +
  sitemap entry; the rest are **disallowed in robots.txt** (crawl-level) or
  `noindex` (index-level; only if crawlable) — pick per §3/§5 trade-offs.
- Best practices: block infinite spaces (unbounded params), keep a
  crawlable path to real category pages, stable sort orders, no session ids.

**Crawl budget** matters mainly for **very large sites (≳1M URLs or ≳10k
URLs changing daily)**. Google balances **crawl capacity** (server health:
latency, availability, no broken infrastructure) × **freshness demand**
(how often content changes). Small sites: fix server latency/5xx first;
budget games are irrelevant below that scale.

**Google crawlers:** categories = *common* (Googlebot web/images,
Googlebot-News, Storebot…), *special-case* (AdSense, analysis), *user-triggered*
(Fetch as Googlebot, URL Inspection). Identify them by user-agent/IP before
blocking anything (§14: overview-google-crawlers).

**Ask Google to recrawl:** small numbers of URLs → Search Console URL
Inspection / Request Indexing; large numbers → **fix the sitemap** and let
Google re-fetch it (§2). There is no way to force indexing.

**Checklist**

- [ ] Filter/sort/search parameter space has an explicit crawl/index policy.
- [ ] Server fast and stable (low 5xx, sane latency) — the real crawl-budget lever.
- [ ] Recrawl requests: SGC for a few URLs, sitemap for the rest.
- [ ] Only intentional Google crawlers are blocked (verify UA before disallow).

---

## 9. Mobile, file types, AMP (brief)

**Mobile-first indexing:** Google indexes the **mobile version** of a page.
Responsive design (same HTML/URL for all devices) is Google's recommended
configuration and makes most of this moot. If you serve separate mobile
content (dynamic serving / m-dot):

- Same primary content, titles, meta descriptions, structured data, robots
  meta tags on mobile and desktop — only the content shown on mobile is
  indexed.
- Desktop is the canonical URL; mobile points to it (`rel=canonical`);
  `hreflang` pairs match device-to-device.
- No URL fragments on mobile URLs; same error-page status both sides;
  don't lazy-load primary content on interaction.

**File types Google can index:** most text-based files (HTML, txt, CSV, XML,
SVG, TeX, source code…) and encoded docs (PDF, Office formats, ePub, RTF…);
type comes from the `Content-Type` header (extension as fallback). Images
(BMP/GIF/JPEG/PNG/WebP/SVG/AVIF) and many video formats are indexable too.
Downloadable docs on your site can appear in Search — see §10 metadata and
§11 removals.

**AMP (only if you use it):** AMP pages are indexed like any other page, same
standards; must follow the AMP HTML spec, validate, serve equivalent content
to the canonical, keep a sensible URL scheme (`example.com/amp/...`). AMP is
optional — no AMP required for any Search feature today.

**Checklist**

- [ ] Responsive (or mobile/desktop content+metadata parity).
- [ ] Important downloadable files intended for Search are indexable; ones that
      aren't meant to surface follow §11.

---

## 10. Page metadata + outbound links (brief)

Sources: `valid-page-metadata`, `special-tags`, `qualify-outbound-links`.

- Put metadata in a **valid `<head>`**: `title`, `meta`, `link`, `script`,
  `style`, `base`, `noscript`, `template`. **Google stops reading the head at
  an invalid/misplaced element** — stray markup before your tags can silently
  drop canonical/noindex/title.
- `<title>` and meta `description` are the snippet sources; keep them unique
  and accurate per indexable page (they don't control indexing, but control
  what shows).
- Google understands a set of `meta` tags (description, viewport, charset,
  robots, googlebot, refresh… — see §14 special-tags for the full list).
- **Qualify outbound links:** `rel="sponsored"` for paid/ad links,
  `rel="ugc"` for user-generated content links, `rel="nofollow"` when you
  don't endorse/can't vouch. Misleading paid links violate spam policies.

**Checklist**

- [ ] Valid `<head>` before any meta/canonical tags on every page.
- [ ] Unique title + description per indexable page.
- [ ] Paid/UGC/unnecessary outbound links carry the right `rel`.

---

## 11. Removals, site moves, A/B testing, pausing (brief)

**Remove content** (`remove-information`, `control-what-you-share`,
`prevent-images-on-your-page`, `keep-redacted-information-out`):

- Emergency: Search Console **Removals tool** (~6 months, all variants of the
  URL). Permanent: delete the content, password-protect it, or add `noindex`
  (crawlable). **Never use robots.txt to "block" a page you want out of the
  index** — it stops snippet removal, not URL removal.
- Images: robots.txt `Googlebot-Image` disallow **or** `X-Robots-Tag: noindex`
  on the image response (not both needed); `noimageindex` on a page only
  covers images as embedded there.
- Redacted docs: actually edit/export files (flattened PNG/WebP, no black-box
  overlays, scrub metadata) *before* publishing; if leaked, delete → Removals
  tool → rehost under a new URL.

**Site moves** (`site-move-with-url-changes`): map old→new URLs, implement
single-hop 301s, keep both properties in Search Console during transition,
update sitemap + internal links + canonicals to the new URLs, monitor
Page Indexing. No fixed recovery time — get redirects right the first time.

**A/B testing** (`website-testing`): no cloaking (never show Googlebot
different content); use `rel=canonical` on variant URLs → original (not
`noindex`); use **`302`, not `301`**, redirects; remove test artifacts as soon
as the test concludes (long-running tests can look like deception).

**Pausing / disabling a site** (`pause-online-business`): **limit
functionality, don't take the site down** — disable cart/checkout, banner the
status (`data-nosnippet` on banner text), update structured data availability,
keep pages up. Full disable only for days at most, and even then: keep
robots.txt crawlable, use `503` + `Retry-After` (never `503` the robots.txt,
never `403/404/410/noindex/disallow-all` — those remove URLs from the index
with slow recovery). Don't use the Removals tool for ordinary closures.

**Checklist**

- [ ] Removals: right tool per intent (temporary tool vs permanent noindex/delete).
- [ ] Site move: full 301 map, one hop, sitemap/links/canonicals updated.
- [ ] A/B: canonical → original, 302s, test ended and cleaned up.
- [ ] Downtime: `503` + `Retry-After`, robots.txt still 200, site not noindexed.

---

## 12. Verification (run after any SEO-affecting change)

Adapt paths/host to the project; all checks are stack-agnostic.

```bash
BASE=https://example.com   # or http://localhost:3000

# robots.txt reachable, 200, declares sitemap; no unsupported directives
curl -s -o /dev/null -w '%{http_code}\n' $BASE/robots.txt
curl -s $BASE/robots.txt | grep -Ei '^(Crawl-delay|Host):' && echo FAIL || echo OK
curl -s $BASE/robots.txt | grep -i '^Sitemap:'

# sitemap reachable; must NOT list noindex/redirect/internal URLs
curl -s -o /dev/null -w '%{http_code}\n' $BASE/sitemap.xml
# path-boundary match: bare 'cart' would false-positive on slugs like .../ceramic-cartridge
curl -s $BASE/sitemap.xml | grep -Ei '/(admin|search|cart|checkout|login)([/?<]|$)' && echo FAIL || echo OK

# status codes: indexable pages 200 (single hop), gone pages 404/410
for p in / /pricing /old-page; do
  printf '%s ' "$p"; curl -s -o /dev/null -w '%{http_code} %{redirect_url}\n' "$BASE$p"
done

# view-source checks (fetch real HTML, not a client-rendered shell)
curl -s $BASE/ | grep -o 'rel="canonical" href="[^"]*"'
curl -s $BASE/internal-search | grep -o 'name="robots" content="[^"]*"'   # expect noindex
curl -s $BASE/login           | grep -o 'name="robots" content="[^"]*"'   # expect noindex
curl -s $BASE/public-page     | grep -o 'name="robots" content="[^"]*"'   # must NOT be noindex

# X-Robots-Tag on non-HTML assets (if applicable)
curl -sI $BASE/assets/private.pdf | grep -i 'x-robots-tag'
```

Runtime / tooling checks:

1. **Search Console URL Inspection** on one public + one noindexed URL after
   deploy; **Page Indexing** report for surprises (Discovered-but-not-indexed
   often = crawl budget, quality, or noindex/robots mistakes).
2. Crawl test: from the homepage, plain `<a href>` clicks must reach every
   important page (no search-box-only or JS-button-only paths).
3. Grep the codebase for regressions: `noindex` on public pages, missing
   canonicals, `Disallow` covering pages that rely on `noindex`, blanket SPA
   soft-404s.

**Definition of done:** applicable §1–§11 checklist rows are ✅ or explicitly
deferred with a reason in the project companion skill/STATUS; §12 verification
run and results recorded.

---

## 13. Red flags — never do these

- ❌ `Disallow` in robots.txt on a page that must stay **out of the index**
  (use allow + `noindex` — robots.txt doesn't remove URLs from the index).
- ❌ `noindex` on pages you want indexed (or on only one of mobile/desktop).
- ❌ JS-only navigation as the sole path to indexable content.
- ❌ Content or pagination behind `#fragment` URLs.
- ❌ Soft-404s (200 shells for missing pages), redirect chains, `301` on
  temporary changes (A/B tests must be `302`).
- ❌ Sitemap entries for noindex, redirect, login, or robots-disallowed URLs.
- ❌ Session ids / opaque id-only / timestamp URLs you want indexed.
- ❌ Cloaking: different content for Googlebot vs humans (any method,
  including robots.txt-based).
- ❌ Blocking an entire site during downtime with `403/404/410`, `noindex`, or
  `Disallow: /` (slow, hard-to-reverse deindexing).
- ❌ `503` on robots.txt itself (stops all crawling).
- ❌ Paid links without `rel="sponsored"`; hiding redacted data with black
  boxes instead of actually editing files.

---

## 14. Google doc index (re-fetch when rules are unclear)

**Crawling & Indexing topic tree (all URLs verified 200, 2026-12-14):**

| Topic | URL |
| --- | --- |
| Crawling & indexing overview (start here) | https://developers.google.com/search/docs/crawling-indexing |
| How Search works (reference) | https://developers.google.com/search/docs/fundamentals/how-search-works |
| Ranking results / how search works (reference) | https://www.google.com/search/howsearchworks/how-search-works/ranking-results |
| URL structure | https://developers.google.com/search/docs/crawling-indexing/url-structure |
| Sitemaps | https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview |
| robots.txt intro | https://developers.google.com/search/docs/crawling-indexing/robots/intro |
| robots.txt spec (Google's interpretation) | https://developers.google.com/search/docs/crawling-indexing/robots/robots_txt |
| Canonicalization / duplicate URLs | https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls |
| Robots meta tag, data-nosnippet, X-Robots-Tag | https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag |
| Block indexing (noindex variants) | https://developers.google.com/search/docs/crawling-indexing/block-indexing |
| All meta tags Google understands | https://developers.google.com/search/docs/crawling-indexing/special-tags |
| Valid HTML page metadata | https://developers.google.com/search/docs/crawling-indexing/valid-page-metadata |
| Make your links crawlable | https://developers.google.com/search/docs/crawling-indexing/links-crawlable |
| Qualify outbound links (rel) | https://developers.google.com/search/docs/crawling-indexing/qualify-outbound-links |
| JavaScript SEO basics | https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics |
| Lazy loading / infinite scroll | https://developers.google.com/search/docs/crawling-indexing/javascript/lazy-loading |
| HTTP status codes & network/DNS errors | https://developers.google.com/search/docs/crawling-indexing/http-network-errors |
| Redirects and Google Search (301/302) | https://developers.google.com/search/docs/crawling-indexing/301-redirects |
| Faceted navigation crawling | https://developers.google.com/search/docs/crawling-indexing/crawling-managing-faceted-navigation |
| Crawl budget (large sites) | https://developers.google.com/search/docs/crawling-indexing/large-site-managing-crawl-budget |
| Google crawlers list | https://developers.google.com/search/docs/crawling-indexing/overview-google-crawlers |
| Ask Google to recrawl your URLs | https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl |
| File types indexable by Google | https://developers.google.com/search/docs/crawling-indexing/indexable-file-types |
| Mobile sites / mobile-first indexing | https://developers.google.com/search/docs/crawling-indexing/mobile |
| AMP on Google Search | https://developers.google.com/search/docs/crawling-indexing/amp |
| Control what you share with Google | https://developers.google.com/search/docs/crawling-indexing/control-what-you-share |
| Remove a page from Google | https://developers.google.com/search/docs/crawling-indexing/remove-information |
| Remove images from Google | https://developers.google.com/search/docs/crawling-indexing/prevent-images-on-your-page |
| Keep redacted information out | https://developers.google.com/search/docs/crawling-indexing/keep-redacted-information-out |
| Site moves with URL changes | https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes |
| A/B testing impact | https://developers.google.com/search/docs/crawling-indexing/website-testing |
| Temporarily pause / disable a website | https://developers.google.com/search/docs/crawling-indexing/pause-online-business |

**Related (outside this tree):** SEO starter guide —
https://developers.google.com/search/docs/fundamentals/seo-starter-guide

---

## 15. Related skills / patterns

- **Ecommerce specialty:** product surfaces, structured data, Merchant Center,
  ecommerce pagination/facets deep-dives → `ecommerce-seo` (it points *down*
  here for shared crawl/index rules; do not duplicate those rules there).
- **Per-site status:** copy this checklist structure into a project companion
  skill (example: `.agents/skills/diy-ecommerce-seo/SKILL.md`) that records
  live status, file paths, and app-specific wording; link back here as the
  baseline authority.
- **External-site audits / reports** (GEO/AEO, third-party URLs): use a
  dedicated audit tool skill (global `seo-geo-aeo`) — it does not replace this
  build/compliance standard.

**Definition of done for crawl/index work:** applicable checklists above are
✅ or explicitly deferred in the project companion skill · §12 verification
run · project STATUS snapshot updated in the same commit.
