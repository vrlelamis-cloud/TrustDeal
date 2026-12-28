import type { ReactNode } from "react";
import { Logo } from "@/components/logo";
import { LangSwitch, ThemeToggle } from "@/components/prefs";
export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pb-10">
      <header className="@container flex items-center justify-between py-4"><Logo /><div className="flex items-center gap-2"><LangSwitch /><ThemeToggle /></div></header>
      <main id="contenu" className="flex-1 pt-4">{children}</main>
    </div>
  );
}
