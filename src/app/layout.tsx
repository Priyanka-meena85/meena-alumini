import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import "./globals.css";
import { PlatformProvider } from "@/components/PlatformContext";
import { SiteShell } from "@/components/SiteShell";
import { AiAssistantWidget } from "@/components/AiAssistantWidget";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-playfair",
  display: "swap",
});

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
    <html lang="en" className={`${inter.variable} ${playfair.variable}`}>
      <body className="antialiased">
        <PlatformProvider>
          <SiteShell>{children}</SiteShell>
          <AiAssistantWidget />
        </PlatformProvider>
      </body>
    </html>
  );
}
