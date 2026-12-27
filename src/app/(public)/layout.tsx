import type { ReactNode } from "react";
import { Logo } from "@/components/logo";
import { LangSwitch } from "@/components/prefs";
export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pb-10">
      <header className="flex items-center justify-between py-4"><Logo /><LangSwitch /></header>
      <main className="flex-1 pt-4">{children}</main>
    </div>
  );
}
