import type { MetadataRoute } from "next";
import { env, isDemoMode } from "@/lib/env";
export const dynamic = "force-dynamic";
/** En démo, rien n'est proposé aux moteurs de recherche. */
export default function robots(): MetadataRoute.Robots {
  if (isDemoMode()) return { rules: { userAgent: "*", disallow: "/" } };
  return { rules: { userAgent: "*", allow: ["/$", "/bienvenue", "/aide", "/conditions", "/confidentialite"], disallow: "/" }, sitemap: `${env().APP_URL}/sitemap.xml` };
}
