import React from "react";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/JsonLd";

export const metadata = buildPageMetadata({
  title: "Alumni Directory & Mentorship",
  description:
    "Connect with verified GT ECA Meena Educational & Welfare Association alumni (SANGAM-2026 Batches 1998-2025), book 1-on-1 mentorship, and update your directory profile.",
  path: "/community",
  keywords: ["Alumni Directory", "1-on-1 Mentorship", "Alumni Startups"],
});

export default function CommunityLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Alumni Directory & Mentorship", path: "/community" },
        ])}
      />
      {children}
    </>
  );
}
