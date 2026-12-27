"use client";
import { createContext, useContext, useMemo, type ReactNode } from "react";
import { makeT, type Lang } from "@/lib/i18n";

const Ctx = createContext<Lang>("fr");
export const LangProvider = ({ lang, children }: { lang: Lang; children: ReactNode }) => <Ctx.Provider value={lang}>{children}</Ctx.Provider>;
export function useI18n() {
  const lang = useContext(Ctx);
  return useMemo(() => ({ lang, t: makeT(lang) }), [lang]);
}
