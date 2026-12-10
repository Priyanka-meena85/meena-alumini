import type { Metadata } from "next";

export const SITE_NAME = "ECA Meena Educational & Welfare Association";
export const SITE_SHORT_NAME = "ECA Meena Association";

export function getSiteUrl(): string {
  const configured =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "") ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "") ||
    "https://meena-alumini.vercel.app";

  return configured.replace(/\/+$/, "");
}

export function buildPageMetadata({
  title,
  description,
  path,
  keywords = [],
  noIndex = false,
}: {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
  noIndex?: boolean;
}): Metadata {
  return {
    title,
    description,
    keywords: [
      "ECA Meena Association",
      "Engineering College Ajmer",
      "GECA Alumni",
      "Student Scholarships Rajasthan",
      "Student Welfare",
      ...keywords,
    ],
    alternates: {
      canonical: path,
    },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title: `${title} | ${SITE_SHORT_NAME}`,
      description,
      url: path,
      images: [
        {
          url: "/eca-logo.png",
          width: 512,
          height: 512,
          alt: "Engineering College Ajmer Meena Association Emblem",
        },
      ],
    },
    twitter: {
      card: "summary",
      title: `${title} | ${SITE_SHORT_NAME}`,
      description,
      images: ["/eca-logo.png"],
    },
    robots: noIndex
      ? { index: false, follow: false }
      : {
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
}
