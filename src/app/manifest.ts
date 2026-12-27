import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "TrustDeal", short_name: "TrustDeal", description: "Achète en confiance, vends en toute sécurité.", start_url: "/", display: "standalone",
    background_color: "#050a18", theme_color: "#050a18", lang: "fr",
    icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }, { src: "/icon-512.png", sizes: "512x512", type: "image/png" }, { src: "/icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" }],
  };
}
