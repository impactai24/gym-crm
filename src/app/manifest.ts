import type { MetadataRoute } from "next";

/** Lets the owner "Add to Home screen": it then opens full screen with its own icon, like an app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Gym Manager",
    short_name: "Gym",
    description: "Members, renewals, fees and WhatsApp reminders for your gym.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#ECEFF3",
    theme_color: "#1B3FAB",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/pwa-icon/192", sizes: "192x192", type: "image/png" },
      { src: "/pwa-icon/512", sizes: "512x512", type: "image/png" },
      { src: "/pwa-icon/512", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
