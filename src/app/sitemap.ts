import type { MetadataRoute } from "next";
import { env, isDemoMode } from "@/lib/env";
export const dynamic = "force-dynamic";
export default function sitemap(): MetadataRoute.Sitemap {
  return isDemoMode() ? [] : ["/bienvenue", "/aide", "/conditions", "/confidentialite"].map((p) => ({ url: env().APP_URL + p }));
}
