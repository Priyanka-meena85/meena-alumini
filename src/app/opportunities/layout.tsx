import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Jobs, Internships & Events",
  description:
    "PSU and tech career referrals, alumni-posted internships, annual conclave QR event passes, and verified student achievement announcements.",
  path: "/opportunities",
  keywords: ["PSU Referrals", "Engineering Internships", "Annual Conclave"],
});

export default function OpportunitiesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
