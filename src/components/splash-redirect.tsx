"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
/** Dans l'application installée, une personne déjà inscrite va droit à la connexion. Sur le web, l'accueil reste l'accueil. */
export function SplashRedirect() {
  const router = useRouter();
  useEffect(() => {
    try { if (matchMedia("(display-mode: standalone)").matches && localStorage.getItem("td_onboarded")) router.replace("/connexion"); } catch { /* stockage bloqué */ }
  }, [router]);
  return null;
}
