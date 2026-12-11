import React from "react";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/JsonLd";

export const metadata = buildPageMetadata({
  title: "Student Welfare & Emergency Aid",
  description:
    "Confidential exam fee assistance, hostel support, laptop grants, women empowerment wing, and voluntary emergency blood donor network for GT ECA Meena scholars and students.",
  path: "/welfare",
  keywords: ["Student Emergency Aid", "Women Empowerment", "Blood Donor Network"],
});

export default function WelfareLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Student Welfare", path: "/welfare" },
        ])}
      />
      {children}
    </>
  );
}
