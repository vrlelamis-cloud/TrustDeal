"use client";
import { Moon, Sun } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LANG_COOKIE, THEME_COOKIE } from "@/lib/i18n";
import { useI18n } from "./i18n-provider";

const save = (name: string, value: string) => { document.cookie = `${name}=${value}; Path=/; Max-Age=31536000; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`; };
export function LangSwitch({ onChange, light = false }: { onChange?: (l: "FR" | "EN") => void; light?: boolean }) {
  const { lang } = useI18n();
  const router = useRouter();
  const next = lang === "fr" ? "en" : "fr";
  return (
    <button type="button" lang={next} onClick={() => { save(LANG_COOKIE, next); onChange?.(next === "en" ? "EN" : "FR"); router.refresh(); }} className={`min-h-11 rounded-lg px-3 font-semibold ${light ? "text-white" : "text-primary-strong"}`}>
      {next === "en" ? "English" : "Français"}
    </button>
  );
}
export function ThemeSwitch() {
  const { t } = useI18n();
  const [dark, setDark] = useState(false);
  useEffect(() => setDark(document.documentElement.classList.contains("dark")), []);
  return (
    <button type="button" aria-pressed={dark} onClick={() => { const d = !dark; setDark(d); save(THEME_COOKIE, d ? "dark" : "light"); document.documentElement.classList.toggle("dark", d); }}
      className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 font-semibold text-primary-strong">
      {dark ? <Sun className="size-5" /> : <Moon className="size-5" />}{dark ? t("Passer en clair", "Use light mode") : t("Passer en sombre", "Use dark mode")}
    </button>
  );
}
