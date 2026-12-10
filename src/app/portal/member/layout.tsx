import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Member & Student Portal",
  description:
    "Digital QR Membership Card, self-service alumni profile, online registration, scholarship tracking, and support helpdesk.",
  path: "/portal/member",
  noIndex: true,
});

export default function MemberPortalLayout({ children }: { children: React.ReactNode }) {
  return children;
}
