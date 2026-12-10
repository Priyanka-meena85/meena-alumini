import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Alumni Directory & Mentorship",
  description:
    "Connect with verified Engineering College Ajmer Meena alumni, book 1-on-1 mentorship with RAS officers and engineers, and explore alumni-founded startups.",
  path: "/community",
  keywords: ["Alumni Directory", "1-on-1 Mentorship", "Alumni Startups"],
});

export default function CommunityLayout({ children }: { children: React.ReactNode }) {
  return children;
}
