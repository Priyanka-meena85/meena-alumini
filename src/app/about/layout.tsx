import React from "react";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/JsonLd";

export const metadata = buildPageMetadata({
  title: "About & Governance",
  description:
    "Mission, executive committee structure, 11-role RBAC governance, and institutional transparency of the GT ECA Meena Educational & Welfare Association.",
  path: "/about",
  keywords: ["Executive Committee", "Governance", "GT ECA Meena Association"],
});

export default function AboutLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "About & Governance", path: "/about" },
        ])}
      />
      {children}
    </>
  );
}
