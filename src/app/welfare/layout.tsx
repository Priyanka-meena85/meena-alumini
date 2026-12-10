import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Student Welfare & Emergency Aid",
  description:
    "Confidential exam fee assistance, hostel support, laptop grants, women empowerment wing, and voluntary emergency blood donor network for Engineering College Ajmer students.",
  path: "/welfare",
  keywords: ["Student Emergency Aid", "Women Empowerment", "Blood Donor Network"],
});

export default function WelfareLayout({ children }: { children: React.ReactNode }) {
  return children;
}
