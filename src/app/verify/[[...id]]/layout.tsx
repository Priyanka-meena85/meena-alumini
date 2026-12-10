import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Public QR Verification",
  description:
    "Verify official ECA Meena Association Membership IDs, Scholarship Receipt Codes, Event QR Passes, and Audited Donation Receipts online.",
  path: "/verify",
  keywords: ["QR Verification", "Certificate Verification", "Membership ID Check"],
});

export default function VerifyLayout({ children }: { children: React.ReactNode }) {
  return children;
}
