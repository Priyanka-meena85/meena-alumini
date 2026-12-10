import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Education & Scholarships",
  description:
    "Smart Scholarship Eligibility Finder, merit and need-based grants, Savitribai Girls STEM Fellowship, and GATE/UPSC/RAS Learning Centre for ECA students.",
  path: "/education",
  keywords: ["ECA Scholarships", "Merit Scholarship", "GATE UPSC RAS"],
});

export default function EducationLayout({ children }: { children: React.ReactNode }) {
  return children;
}
