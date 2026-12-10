import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Admin Governance ERP",
  description:
    "Role-based Member CRM, scholarship approvals, welfare workflow, financial vouchers, and audit logs for ECA Meena Association committee officers.",
  path: "/portal/admin",
  noIndex: true,
});

export default function AdminPortalLayout({ children }: { children: React.ReactNode }) {
  return children;
}
