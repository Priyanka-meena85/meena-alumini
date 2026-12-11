import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getSiteUrl();
  const now = new Date();

  const routes: Array<{ path: string; priority: number; changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"] }> = [
    { path: "/", priority: 1.0, changeFrequency: "daily" },
    { path: "/about", priority: 0.85, changeFrequency: "monthly" },
    { path: "/education", priority: 0.95, changeFrequency: "weekly" },
    { path: "/welfare", priority: 0.9, changeFrequency: "weekly" },
    { path: "/community", priority: 0.9, changeFrequency: "weekly" },
    { path: "/opportunities", priority: 0.9, changeFrequency: "daily" },
    { path: "/donate", priority: 0.85, changeFrequency: "weekly" },
    { path: "/verify", priority: 0.7, changeFrequency: "monthly" },
    { path: "/privacy", priority: 0.5, changeFrequency: "yearly" },
    { path: "/terms", priority: 0.5, changeFrequency: "yearly" },
    { path: "/llms.txt", priority: 0.5, changeFrequency: "monthly" },
  ];

  return routes.map((route) => ({
    url: `${baseUrl}${route.path}`,
    lastModified: now,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
}
