import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/seo";
import { SEED_DATABASE } from "@/lib/seed-data";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getSiteUrl();
  const now = new Date();

  const staticRoutes: Array<{
    path: string;
    priority: number;
    changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
  }> = [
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

  const scholarshipRoutes = SEED_DATABASE.scholarships.map((s) => ({
    path: `/scholarships/${encodeURIComponent(s.id)}`,
    priority: 0.85,
    changeFrequency: "weekly" as const,
  }));

  const eventRoutes = SEED_DATABASE.events
    .filter((e) => e.isPublished)
    .map((e) => ({
      path: `/events/${encodeURIComponent(e.id)}`,
      priority: 0.8,
      changeFrequency: "weekly" as const,
    }));

  const uniqueCities = Array.from(
    new Set(
      SEED_DATABASE.members
        .filter((m) => m.status === "Approved" && m.city.trim())
        .map((m) => m.city.trim())
    )
  ).slice(0, 12);

  const chapterRoutes = uniqueCities.map((city) => ({
    path: `/chapters/${encodeURIComponent(city)}`,
    priority: 0.75,
    changeFrequency: "weekly" as const,
  }));

  return [...staticRoutes, ...scholarshipRoutes, ...eventRoutes, ...chapterRoutes].map((route) => ({
    url: `${baseUrl}${route.path}`,
    lastModified: now,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
}
