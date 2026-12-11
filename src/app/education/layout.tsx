import React from "react";
import { buildPageMetadata, getSiteUrl } from "@/lib/seo";
import { JsonLd } from "@/components/JsonLd";
import { SEED_DATABASE } from "@/lib/seed-data";

export const metadata = buildPageMetadata({
  title: "Education & Scholarships",
  description:
    "Smart Scholarship Eligibility Finder, merit and need-based grants, Savitribai Girls STEM Fellowship, and GATE/UPSC/RAS Learning Centre for ECA students.",
  path: "/education",
  keywords: ["ECA Scholarships", "Merit Scholarship", "GATE UPSC RAS"],
});

export default function EducationLayout({ children }: { children: React.ReactNode }) {
  const baseUrl = getSiteUrl();
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${baseUrl}/` },
      { "@type": "ListItem", position: 2, name: "Education & Scholarships", item: `${baseUrl}/education` },
    ],
  };

  const scholarshipListJsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "GT ECA Meena Association Scholarship Programs 2026-27",
    itemListElement: SEED_DATABASE.scholarships.map((sch, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: sch.title,
      description: sch.description,
      url: `${baseUrl}/education#scholarships-grid`,
    })),
  };

  return (
    <>
      <JsonLd data={breadcrumbJsonLd} />
      <JsonLd data={scholarshipListJsonLd} />
      {children}
    </>
  );
}
