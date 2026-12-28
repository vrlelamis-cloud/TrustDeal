"use client";
import { createContext, useContext, useMemo, type ReactNode } from "react";
import { makeT, type Lang } from "@/lib/i18n";

/** `direct` : version officielle, où l'acheteur paie le vendeur lui-même. */
const Ctx = createContext<{ lang: Lang; direct: boolean }>({ lang: "fr", direct: false });
export const LangProvider = ({ lang, direct, children }: { lang: Lang; direct: boolean; children: ReactNode }) => <Ctx.Provider value={useMemo(() => ({ lang, direct }), [lang, direct])}>{children}</Ctx.Provider>;
export function useI18n() {
  const { lang, direct } = useContext(Ctx);
  return useMemo(() => ({ lang, direct, t: makeT(lang) }), [lang, direct]);
}
