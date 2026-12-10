import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "About & Governance",
  description:
    "Mission, executive committee structure, 11-role RBAC governance, and institutional transparency of the ECA Meena Educational & Welfare Association at Engineering College Ajmer.",
  path: "/about",
  keywords: ["Executive Committee", "Governance", "GECA Ajmer"],
});

export default function AboutLayout({ children }: { children: React.ReactNode }) {
  return children;
}
