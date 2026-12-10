import type { Metadata } from "next";
import "./globals.css";
import { PlatformProvider } from "@/components/PlatformContext";
import { SiteShell } from "@/components/SiteShell";
import { AiAssistantWidget } from "@/components/AiAssistantWidget";

export const metadata: Metadata = {
  title: "ECA Meena Educational & Welfare Association | Digital Platform",
  description:
    "One Association. One Digital Platform. Unlimited Opportunities. Scholarships, Student Welfare, Alumni Mentorship, Career Network & Transparent Governance.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        <PlatformProvider>
          <SiteShell>{children}</SiteShell>
          <AiAssistantWidget />
        </PlatformProvider>
      </body>
    </html>
  );
}
