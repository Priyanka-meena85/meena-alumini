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
  themeColor: "#142157",
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${SITE_NAME} | Digital Platform`,
    template: `%s | ${SITE_SHORT_NAME}`,
  },
  description:
    "One Association. One Digital Platform. Unlimited Opportunities. Scholarships, Student Welfare, Alumni Mentorship, Career Network & Transparent Governance for Engineering College Ajmer.",
  keywords: [
    "ECA Meena Association",
    "Engineering College Ajmer",
    "GECA Ajmer Alumni",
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
    icon: "/eca-logo.png",
    apple: "/eca-logo.png",
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: SITE_NAME,
    title: `${SITE_NAME} | Digital Platform`,
    description:
      "Scholarships, confidential student welfare, verified alumni mentorship, PSU/tech career referrals, and audited fund transparency for Engineering College Ajmer.",
    url: "/",
    images: [
      {
        url: "/eca-logo.png",
        width: 512,
        height: 512,
        alt: "ECA Meena Educational & Welfare Association Emblem",
      },
    ],
  },
  twitter: {
    card: "summary",
    title: `${SITE_NAME} | Digital Platform`,
    description:
      "Scholarships, student welfare, alumni mentorship & audited fund transparency for Engineering College Ajmer.",
    images: ["/eca-logo.png"],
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
    logo: `${siteUrl}/eca-logo.png`,
    description:
      "Educational upliftment, student scholarships, emergency welfare support, alumni mentorship, and transparent community governance for Engineering College Ajmer.",
    address: {
      "@type": "PostalAddress",
      streetAddress: "Badliya Chouraha, NH-8, Near Engineering College Ajmer",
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
