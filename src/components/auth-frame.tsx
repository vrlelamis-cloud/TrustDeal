"use client";
import type { ReactNode } from "react";
import { useI18n } from "./i18n-provider";
import { Logo } from "./logo";
import { LangSwitch, ThemeToggle } from "./prefs";
import { Tilt } from "./tilt";
import { Rosette, TrustShield, type ShieldState } from "./trust-shield";

export type Scene = { left?: boolean; right?: boolean; coin?: boolean; state?: ShieldState; caption: string };

/** Cadre commun à tous les écrans d'accès : la scène réagit à ce que la personne remplit. */
export function AuthFrame({ title, sub, scene, children }: { title: string; sub?: string; scene: Scene; children: ReactNode }) {
  const { t } = useI18n();
  const { caption, ...shield } = scene;
  const turn = Number(!!scene.left) + Number(!!scene.right) + (scene.state === "ok" ? 3 : 0);
  const facts = [
    [t("L'acheteur paie", "The buyer pays"), t("Le partenaire de paiement garde l'argent.", "The payment partner holds the money.")],
    [t("Le vendeur expédie", "The seller ships"), t("Il sait que le paiement est confirmé.", "They know the payment is confirmed.")],
    [t("Le produit est vérifié", "The item is checked"), t("Le vendeur reçoit son argent.", "The seller gets their money.")],
  ];
  return (
    <div className="flex min-h-[calc(100dvh-2.25rem)] flex-col bg-scene lg:grid lg:grid-cols-2">
      <section aria-label="TrustDeal" className="scene px-5 pt-3 pb-12 lg:flex lg:flex-col lg:px-12 lg:pt-8 lg:pb-12">
        <Rosette turn={turn} className="top-1/2 left-1/2 -mt-64 -ml-64 size-128 lg:-mt-84 lg:-ml-76 lg:size-152" />
        <header className="flex items-center justify-between"><Logo /><div className="flex items-center gap-2"><LangSwitch /><ThemeToggle /></div></header>
        <div className="grid justify-items-center lg:flex-1 lg:content-center">
          <Tilt><TrustShield {...shield} orbit size={176} className="lg:size-72" /></Tilt>
          <p key={caption} className="enter font-semibold text-scene-ink lg:mt-6 lg:text-xl" aria-hidden>{caption}</p>
        </div>
        <ol className="hidden grid-cols-3 gap-6 lg:grid">
          {facts.map(([a, b]) => <li key={a} className="border-t border-scene-line pt-3"><p className="font-bold">{a}</p><p className="text-[0.95rem] text-soft">{b}</p></li>)}
        </ol>
      </section>
      <main id="contenu" className="relative -mt-7 flex-1 rounded-t-[2rem] bg-surface px-5 pt-7 pb-10 lg:mt-0 lg:grid lg:content-center lg:rounded-none lg:px-12">
        <div className="mx-auto w-full max-w-md">
          <h1 className="text-[2rem]">{title}</h1>
          {sub && <p className="mt-1.5 text-soft">{sub}</p>}
          <div className="mt-5">{children}</div>
        </div>
      </main>
    </div>
  );
}
