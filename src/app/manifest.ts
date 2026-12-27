import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "TrustDeal", short_name: "TrustDeal", description: "Achète en confiance, vends en toute sécurité.", id: "/", start_url: "/", scope: "/", categories: ["shopping", "finance"], display: "standalone",
    background_color: "#050a18", theme_color: "#050a18", lang: "fr",
    shortcuts: [{ name: "Nouvelle transaction", url: "/transactions/nouvelle", icons: [{ src: "/icon-192.png", sizes: "192x192" }] }, { name: "Mes transactions", url: "/transactions", icons: [{ src: "/icon-192.png", sizes: "192x192" }] }],
    icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }, { src: "/icon-512.png", sizes: "512x512", type: "image/png" }, { src: "/icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" }],
  };
}
