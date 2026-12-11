import React from "react";
import type { Metadata } from "next";
import { HomeClient } from "@/components/HomeClient";
import { HOME_FAQS } from "@/lib/home-faqs";
import { JsonLd } from "@/components/JsonLd";
import { buildPageMetadata, getSiteUrl, SITE_NAME } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "One Association · One Digital Platform",
  description:
    "Official digital platform for GT ECA Meena Educational & Welfare Association: scholarships, confidential student welfare, SANGAM-2026 alumni directory, mentorship, career referrals, and transparent fund audits.",
  path: "/",
  keywords: [
    "Engineering College Ajmer Meena Alumni",
    "ECA Meena Educational and Welfare Association",
    "SANGAM 2026 Directory",
  ],
});

export default function HomePage() {
  const baseUrl = getSiteUrl();

  const websiteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: baseUrl,
    potentialAction: {
      "@type": "SearchAction",
      target: `${baseUrl}/verify/{search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: HOME_FAQS.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };

  return (
    <>
      <JsonLd data={websiteJsonLd} />
      <JsonLd data={faqJsonLd} />
      <HomeClient />
    </>
  );
}
