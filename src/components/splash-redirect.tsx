"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
export function SplashRedirect({ to }: { to: string }) {
  const router = useRouter();
  useEffect(() => {
    let dest = to, wait = 1500;
    try { if (to === "/bienvenue" && localStorage.getItem("td_onboarded")) { dest = "/connexion"; wait = 0; } } catch { /* stockage bloqué */ }
    const id = setTimeout(() => router.replace(dest), wait);
    return () => clearTimeout(id);
  }, [to, router]);
  return null;
}
