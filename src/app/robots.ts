import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getSiteUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/about",
          "/education",
          "/welfare",
          "/community",
          "/opportunities",
          "/donate",
          "/verify",
          "/privacy",
          "/terms",
        ],
        disallow: ["/api/", "/portal/admin", "/portal/member"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
