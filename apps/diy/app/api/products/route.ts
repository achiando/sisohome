import { NextResponse } from "next/server";
import { getCatalogPage } from "@/lib/products";
import { CATALOG_PAGE_SIZE, CATALOG_SORT_KEYS, type CatalogSort } from "@/lib/catalog";

export const runtime = "nodejs";

/**
 * Public catalog pagination for the storefront "Show more" button.
 * GET /api/products?category=<slug>&q=<query>&sort=<sort>&page=<n>
 *
 * Read-only public catalog data (isActive products only) — same posture
 * as /api/search: no auth. Inputs are length-capped and clamped; an
 * invalid sort or page degrades to the defaults instead of erroring.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  const category = (searchParams.get("category") ?? "").trim().slice(0, 100);
  const q = (searchParams.get("q") ?? "").trim().slice(0, 200);
  const sortParam = searchParams.get("sort") ?? "popular";
  const sort: CatalogSort = CATALOG_SORT_KEYS.includes(sortParam)
    ? (sortParam as CatalogSort)
    : "popular";
  const parsed = Number.parseInt(searchParams.get("page") ?? "1", 10);
  const page = Number.isFinite(parsed) && parsed > 0 ? Math.min(parsed, 10_000) : 1;

  const result = await getCatalogPage({
    category: category || undefined,
    q: q || undefined,
    sort,
    page,
    pageSize: CATALOG_PAGE_SIZE,
  });

  return NextResponse.json({ success: true, ...result });
}
