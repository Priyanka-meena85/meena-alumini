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
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Playfair+Display:wght@600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased">
        <PlatformProvider>
          <SiteShell>{children}</SiteShell>
          <AiAssistantWidget />
        </PlatformProvider>
      </body>
    </html>
  );
}
