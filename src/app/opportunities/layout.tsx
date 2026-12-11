import React from "react";
import { buildPageMetadata, getSiteUrl } from "@/lib/seo";
import { JsonLd } from "@/components/JsonLd";
import { SEED_DATABASE } from "@/lib/seed-data";

export const metadata = buildPageMetadata({
  title: "Jobs, Internships & Events",
  description:
    "PSU and tech career referrals, alumni-posted internships, annual conclave QR event passes, and verified student achievement announcements.",
  path: "/opportunities",
  keywords: ["PSU Referrals", "Engineering Internships", "Annual Conclave"],
});

export default function OpportunitiesLayout({ children }: { children: React.ReactNode }) {
  const baseUrl = getSiteUrl();
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${baseUrl}/` },
      { "@type": "ListItem", position: 2, name: "Careers & Events", item: `${baseUrl}/opportunities` },
    ],
  };

  const eventJsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: SEED_DATABASE.events.map((ev, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      item: {
        "@type": "Event",
        name: ev.title,
        startDate: ev.date,
        eventAttendanceMode:
          ev.mode === "Online"
            ? "https://schema.org/OnlineEventAttendanceMode"
            : ev.mode === "Hybrid"
            ? "https://schema.org/MixedEventAttendanceMode"
            : "https://schema.org/OfflineEventAttendanceMode",
        location: {
          "@type": "Place",
          name: ev.venue,
        },
        description: ev.description,
        organizer: {
          "@type": "Organization",
          name: "GT ECA Meena Educational & Welfare Association",
          url: baseUrl,
        },
      },
    })),
  };

  return (
    <>
      <JsonLd data={breadcrumbJsonLd} />
      <JsonLd data={eventJsonLd} />
      {children}
    </>
  );
}
