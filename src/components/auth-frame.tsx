"use client";
import type { ReactNode } from "react";
import { useI18n } from "./i18n-provider";
import { Logo } from "./logo";
import { LangSwitch, ThemeToggle } from "./prefs";
import { Seal, type SealMood } from "./seal";

/** `seed` : ce que la personne écrit regrave son sceau. `left`, `right` : une moitié s'allume quand sa part est remplie ; les deux se joignent à la fin. */
export type Scene = { seed?: string; left?: boolean; right?: boolean; coin?: boolean; state?: SealMood; caption: string };

/** Cadre commun à tous les écrans d'accès : la scène réagit à ce que la personne remplit. */
export function AuthFrame({ title, sub, scene, children }: { title: string; sub?: string; scene: Scene; children: ReactNode }) {
  const { t, direct } = useI18n();
  const { caption, left = true, right = true, coin = left && right, state = "idle", seed } = scene;
  const gap = state === "ok" ? 0 : state === "error" ? 64 : left && right ? 8 : left || right ? 26 : 44;
  const facts = [
    [t("L'acheteur paie", "The buyer pays"), direct ? t("Après avoir vérifié le produit.", "After checking the item.") : t("Le partenaire de paiement garde l'argent.", "The payment partner holds the money.")],
    [t("Le vendeur expédie", "The seller ships"), direct ? t("Le prix est déjà accepté par écrit.", "The price is already accepted in writing.") : t("Il sait que le paiement est confirmé.", "They know the payment is confirmed.")],
    [t("Le produit est vérifié", "The item is checked"), direct ? t("L'acheteur peut le refuser.", "The buyer can refuse it.") : t("Le vendeur reçoit son argent.", "The seller gets their money.")],
  ];
  return (
    <div className="flex min-h-[calc(100dvh-2.25rem)] flex-col lg:grid lg:grid-cols-[1.1fr_1fr]">
      <section aria-label="TrustDeal" className="relative isolate overflow-hidden px-5 pb-5 lg:flex lg:flex-col lg:px-10 lg:pb-10">
        <header className="@container flex h-16 items-center justify-between lg:h-20"><Logo /><div className="flex items-center gap-1"><LangSwitch /><ThemeToggle /></div></header>
        <div className="grid justify-items-center lg:flex-1 lg:content-center">
          <Seal seed={seed || "TrustDeal"} dial ground intro lit={[left ? 4 : 0, right ? 4 : 0]} place={coin ? "held" : null} gap={gap} mood={state} className="-z-10 size-40 lg:size-[min(27rem,52dvh)]" />
          <p key={caption} className="enter mt-3.5 font-semibold lg:mt-10 lg:text-xl" aria-hidden>{caption}</p>
        </div>
        <ol className="mt-8 hidden grid-cols-3 gap-6 lg:grid">
          {facts.map(([a, b]) => <li key={a} className="border-t-2 border-ink pt-3"><p className="font-bold">{a}</p><p className="text-[0.95rem] text-soft">{b}</p></li>)}
        </ol>
      </section>
      <main id="contenu" className="flex-1 border-t border-line bg-surface px-5 pt-6 pb-10 lg:grid lg:content-center lg:border-t-0 lg:border-l lg:px-12">
        <div className="mx-auto w-full max-w-md">
          <h1 className="text-[1.9rem]">{title}</h1>
          {sub && <p className="mt-1.5 text-soft">{sub}</p>}
          <div className="mt-5">{children}</div>
        </div>
      </main>
    </div>
  );
}
