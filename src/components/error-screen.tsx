import type { ReactNode } from "react";
import { TrustShield } from "./trust-shield";
/** Un seul visage pour toutes les erreurs. Jamais de détail technique : il reste dans les journaux du serveur. */
export const ErrorScreen = ({ code, title, children, actions }: { code: string; title: string; children: ReactNode; actions: ReactNode }) => (
  <main id="contenu" className="mx-auto grid min-h-[85dvh] max-w-md place-content-center justify-items-center gap-3 px-5 text-center">
    <TrustShield size={132} left={false} right={false} state="error" />
    <p className="font-semibold text-soft">{code}</p>
    <h1 className="text-3xl">{title}</h1>
    <p className="max-w-sm text-soft">{children}</p>
    <div className="mt-3 grid w-full gap-3">{actions}</div>
  </main>
);
