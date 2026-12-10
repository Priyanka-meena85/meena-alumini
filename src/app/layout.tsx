import type { Metadata, Viewport } from "next";
import "./globals.css";
import { PlatformProvider } from "@/components/PlatformContext";
import { SiteShell } from "@/components/SiteShell";
import { AiAssistantWidget } from "@/components/AiAssistantWidget";
import { getSiteUrl, SITE_NAME, SITE_SHORT_NAME } from "@/lib/seo";

const siteUrl = getSiteUrl();

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0B3270",
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${SITE_NAME} | Digital Platform`,
    template: `%s | ${SITE_SHORT_NAME}`,
  },
  description:
    "One Association. One Digital Platform. Unlimited Opportunities. Scholarships, Student Welfare, SANGAM-2026 Alumni & Student Directory, Mentorship & Transparent Governance for GT ECA Meena Educational & Welfare Association.",
  keywords: [
    "GT ECA Meena Association",
    "ECA Meena Educational and Welfare Association",
    "SANGAM 2026 Directory",
    "Student Scholarship Portal",
    "Student Welfare Fund",
    "Alumni Mentorship India",
    "QR Membership Verification",
  ],
  authors: [{ name: SITE_NAME }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  alternates: {
    canonical: "/",
  },
  icons: {
    icon: "/eca-logo.jpg",
    apple: "/eca-logo.jpg",
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: SITE_NAME,
    title: `${SITE_NAME} | Digital Platform`,
    description:
      "Scholarships, confidential student welfare, SANGAM-2026 verified alumni & student directory, career referrals, and audited fund transparency.",
    url: "/",
    images: [
      {
        url: "/eca-logo.jpg",
        width: 512,
        height: 512,
        alt: "GT ECA Meena Educational & Welfare Association Logo",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} | Digital Platform`,
    description:
      "Scholarships, student welfare, SANGAM-2026 alumni network & audited fund transparency.",
    images: ["/eca-logo.jpg"],
  },
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
    other: process.env.BING_SITE_VERIFICATION
      ? { "msvalidate.01": process.env.BING_SITE_VERIFICATION }
      : undefined,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-snippet": -1,
      "max-image-preview": "large",
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const organizationJsonLd = {
    "@context": "https://schema.org",
    "@type": "EducationalOrganization",
    name: SITE_NAME,
    alternateName: SITE_SHORT_NAME,
    url: siteUrl,
    logo: `${siteUrl}/eca-logo.jpg`,
    description:
      "Educational upliftment, student scholarships, emergency welfare support, SANGAM-2026 alumni mentorship, and transparent community governance for GT ECA Meena Educational & Welfare Association.",
    address: {
      "@type": "PostalAddress",
      streetAddress: "Badliya Chouraha, NH-8, Ajmer",
      addressLocality: "Ajmer",
      addressRegion: "Rajasthan",
      postalCode: "305025",
      addressCountry: "IN",
    },
    contactPoint: {
      "@type": "ContactPoint",
      email: "desk@ecameena.org",
      telephone: "+91-145-297-0108",
      contactType: "Student Helpdesk",
    },
  };

  return (
    <html lang="en">
      <body className="antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
        <PlatformProvider>
          <SiteShell>{children}</SiteShell>
          <AiAssistantWidget />
        </PlatformProvider>
      </body>
    </html>
  );
}
