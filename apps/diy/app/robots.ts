import type { MetadataRoute } from "next"
import { siteUrl } from "@/lib/seo"

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      // OpenAI commerce crawlers: explicit allow so ChatGPT discovery keeps
      // working even if the catch-all rule below changes later.
      {
        userAgent: ["GPTBot", "ChatGPT-User", "OAI-SearchBot"],
        allow: "/",
        disallow: "/admin",
      },
      {
        userAgent: "*",
        allow: "/",
        disallow: "/admin",
      },
    ],
    sitemap: `${siteUrl()}/sitemap.xml`,
  }
}
