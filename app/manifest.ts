import type { MetadataRoute } from "next"

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "The Resonance Foundation",
    short_name: "Resonance",
    start_url: "/",
    display: "browser",
    background_color: "#fafafd",
    theme_color: "#2e3a68",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  }
}
