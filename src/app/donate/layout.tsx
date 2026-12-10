import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Donate & Fund Transparency",
  description:
    "Contribute to Scholarship, Student Emergency, Girls Empowerment, and Education Development funds with instant QR receipts and live audited utilization reports.",
  path: "/donate",
  keywords: ["Scholarship Fund Donation", "Audited Fund Transparency", "UPI Receipt"],
});

export default function DonateLayout({ children }: { children: React.ReactNode }) {
  return children;
}
