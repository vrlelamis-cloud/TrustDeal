"use client";
import { Monitor, Moon, Sun } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { LANG_COOKIE, THEME_COOKIE } from "@/lib/i18n";
import { useI18n } from "./i18n-provider";

const save = (name: string, value: string) => { document.cookie = `${name}=${value}; Path=/; Max-Age=31536000; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`; };
export function LangSwitch({ onChange }: { onChange?: (l: "FR" | "EN") => void }) {
  const { lang } = useI18n();
  const router = useRouter();
  const next = lang === "fr" ? "en" : "fr";
  return (
    <button type="button" lang={next} onClick={() => { save(LANG_COOKIE, next); onChange?.(next === "en" ? "EN" : "FR"); router.refresh(); }} className="min-h-12 rounded-xl px-3 font-semibold text-primary-strong transition-colors duration-200 active:bg-primary-soft">
      {next === "en" ? "English" : "Français"}
    </button>
  );
}

type Theme = "auto" | "light" | "dark";
const read = (): Theme => { const c = document.documentElement.classList; return c.contains("dark") ? "dark" : c.contains("light") ? "light" : "auto"; };
const isDark = () => { const v = read(); return v === "dark" || (v === "auto" && matchMedia("(prefers-color-scheme: dark)").matches); };
const EVENT = "td-theme";
function apply(v: Theme, from?: HTMLElement) {
  // Enregistré tout de suite : changer de page pendant l'animation ne perd pas le choix
  if (v === "auto") document.cookie = `${THEME_COOKIE}=; Path=/; Max-Age=0`; else save(THEME_COOKIE, v);
  const set = () => {
    document.documentElement.classList.remove("light", "dark");
    if (v !== "auto") document.documentElement.classList.add(v);
    const color = getComputedStyle(document.documentElement).getPropertyValue("--page").trim();
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", color));
    flushSync(() => dispatchEvent(new Event(EVENT)));
  };
  // Le nouveau fond s'ouvre en cercle depuis le bouton ; changement direct si le navigateur ou la personne ne le veut pas
  if (!from || !document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return set();
  const r = from.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
  const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  void document.startViewTransition(set).ready.then(() => document.documentElement.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] }, { duration: 420, easing: "cubic-bezier(0.2, 0.9, 0.3, 1)", pseudoElement: "::view-transition-new(root)" })).catch(() => {});
}
function useTheme() {
  const [v, setV] = useState<{ theme: Theme; dark: boolean } | null>(null);
  useEffect(() => {
    const up = () => setV({ theme: read(), dark: isDark() });
    const mq = matchMedia("(prefers-color-scheme: dark)");
    up(); addEventListener(EVENT, up); mq.addEventListener("change", up);
    return () => { removeEventListener(EVENT, up); mq.removeEventListener("change", up); };
  }, []);
  return v;
}
/** Bouton rapide clair / sombre, présent sur tous les écrans. L'icône suit le thème sans attendre le script. */
export function ThemeToggle({ className = "text-primary-strong" }: { className?: string }) {
  const { t } = useI18n();
  const v = useTheme();
  return (
    <button type="button" onClick={(e) => apply(isDark() ? "light" : "dark", e.currentTarget)} aria-label={v?.dark ? t("Activer le fond clair", "Use light background") : t("Activer le fond sombre", "Use dark background")}
      className={`grid size-12 shrink-0 place-items-center rounded-xl transition duration-200 active:scale-95 ${className}`}>
      <Moon className="size-6 dark:hidden" aria-hidden /><Sun className="hidden size-6 dark:block" aria-hidden />
    </button>
  );
}
export function ThemeChoice() {
  const { t } = useI18n();
  const v = useTheme();
  const options = [["auto", t("Auto", "Auto"), Monitor], ["light", t("Clair", "Light"), Sun], ["dark", t("Sombre", "Dark"), Moon]] as const;
  return (
    <fieldset>
      <legend className="text-lg font-bold">{t("Fond", "Background")}</legend>
      <p className="mb-3 text-soft">{t("Auto suit le réglage de ton téléphone.", "Auto follows your phone's setting.")}</p>
      <div className="grid grid-cols-3 gap-2">
        {options.map(([k, label, Icon]) => (
          <label key={k} className={`grid min-h-20 cursor-pointer content-center justify-items-center gap-1.5 rounded-2xl border-2 font-semibold transition duration-200 active:scale-[0.98] has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary ${v?.theme === k ? "border-primary bg-primary-soft text-primary-strong" : "border-line text-soft"}`}>
            <input type="radio" name="theme" checked={v?.theme === k} onChange={(e) => apply(k, e.currentTarget.parentElement!)} className="sr-only" />
            <Icon className="size-6" aria-hidden />{label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
