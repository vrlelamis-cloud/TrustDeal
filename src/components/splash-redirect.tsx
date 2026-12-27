"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
export function SplashRedirect({ to }: { to: string }) {
  const router = useRouter();
  useEffect(() => {
    let dest = to;
    try { if (to === "/bienvenue" && localStorage.getItem("td_onboarded")) dest = "/connexion"; } catch { /* stockage bloqué */ }
    const id = setTimeout(() => router.replace(dest), 1100);
    return () => clearTimeout(id);
  }, [to, router]);
  return null;
}
