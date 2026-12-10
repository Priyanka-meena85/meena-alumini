import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "GT ECA Meena Educational & Welfare Association",
    short_name: "GT ECA Meena",
    description:
      "Official digital platform for scholarships, student welfare, SANGAM-2026 alumni & student directory, mentorship, and transparent governance.",
    start_url: "/",
    display: "standalone",
    background_color: "#FFFFFF",
    theme_color: "#0B3270",
    icons: [
      {
        src: "/eca-logo.jpg",
        sizes: "512x512",
        type: "image/jpeg",
      },
    ],
  };
}
