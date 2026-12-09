import type { MetadataRoute } from "next"

// ISR hourly (not every 60s): ~1.9MB body, product changes appear within the hour.
export const revalidate = 3600
import { prisma } from "@/lib/db"
import { siteUrl } from "@/lib/seo"

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrlBase = siteUrl()
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: siteUrlBase, changeFrequency: "daily", priority: 1 },
    { url: `${siteUrlBase}/products`, changeFrequency: "daily", priority: 0.9 },
    { url: `${siteUrlBase}/projects`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${siteUrlBase}/assistant`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${siteUrlBase}/about`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${siteUrlBase}/contact`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${siteUrlBase}/terms`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${siteUrlBase}/privacy`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${siteUrlBase}/cookies`, changeFrequency: "yearly", priority: 0.3 },
  ]

  const [categories, products, projects] = await Promise.all([
    prisma.diyCategory.findMany({
      where: { isActive: true },
      select: { slug: true, updatedAt: true },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.diyProduct.findMany({
      where: { isActive: true },
      select: {
        slug: true,
        updatedAt: true,
        category: { select: { slug: true } },
      },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.diyProject.findMany({
      where: { isActive: true },
      select: { slug: true, updatedAt: true },
      orderBy: { sortOrder: "asc" },
    }),
  ])

  return [
    ...staticRoutes,
    ...categories.map((category) => ({
      url: `${siteUrlBase}/products/${category.slug}`,
      lastModified: category.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...products.map((product) => ({
      url: `${siteUrlBase}/products/${product.category.slug}/${product.slug}`,
      lastModified: product.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...projects.map((project) => ({
      url: `${siteUrlBase}/projects/${project.slug}`,
      lastModified: project.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ]
}
