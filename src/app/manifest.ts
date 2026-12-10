import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ECA Meena Educational & Welfare Association",
    short_name: "ECA Meena",
    description:
      "Official digital platform for scholarships, student welfare, alumni mentorship, career referrals, and transparent governance at Engineering College Ajmer.",
    start_url: "/",
    display: "standalone",
    background_color: "#FFFFFF",
    theme_color: "#142157",
    icons: [
      {
        src: "/eca-logo.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
