"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import { MoneyTrack } from "@/components/money-track";
import { Button } from "@/components/ui";
import { formatXaf } from "@/lib/format";

export function Onboarding() {
  const { t, lang } = useI18n();
  const router = useRouter();
  const [i, setI] = useState(0);
  const steps = [
    { status: "AWAITING_PAYMENT" as const, title: t("Mettez-vous d'accord", "Agree on the deal"), text: t("Le vendeur crée la transaction et envoie un lien sur WhatsApp. L'acheteur voit le produit, le prix et les conditions avant de payer.", "The seller creates the deal and sends a link on WhatsApp. The buyer sees the item, price and terms before paying.") },
    { status: "SHIPPED" as const, title: t("L'argent attend au milieu", "The money waits in the middle"), text: t("L'acheteur paie. Un partenaire de paiement garde l'argent pendant que le vendeur expédie.", "The buyer pays. A payment partner holds the money while the seller ships.") },
    { status: "PAYOUT_CONFIRMED" as const, title: t("Reçu, vérifié, versé", "Received, checked, paid"), text: t("L'acheteur vérifie le produit et confirme. Le vendeur est payé. En cas de problème, un litige bloque l'argent.", "The buyer checks the item and confirms. The seller is paid. If something is wrong, a dispute keeps the money on hold.") },
  ];
  const leave = (to: string) => { try { localStorage.setItem("td_onboarded", "1"); } catch { /* sans stockage, l'accueil réapparaît */ } router.push(to); };
  const s = steps[i];
  return (
    <div className="flex min-h-[calc(100dvh-10rem)] flex-col">
      <MoneyTrack status={s.status} t={t} amount={formatXaf(50_000, lang)} />
      <div className="mt-8 flex-1" aria-live="polite">
       <div key={i} className="enter">
        <h1 className="text-[2.6rem]">{s.title}</h1>
        <p className="mt-3 text-lg text-soft">{s.text}</p>
       </div>
      </div>
      <div className="mb-5 grid grid-cols-3 gap-2">
        {steps.map((x, k) => <button key={x.status} type="button" onClick={() => setI(k)} aria-current={k === i ? "step" : undefined} aria-label={`${t("Étape", "Step")} ${k + 1} : ${x.title}`} className="grid min-h-11 items-center rounded-lg"><span className="h-1.5 overflow-hidden rounded-full bg-line"><span className={`block h-full origin-left rounded-full bg-primary transition-transform duration-500 ease-settle ${k <= i ? "" : "scale-x-0"}`} /></span></button>)}
      </div>
      {i < 2 ? (
        <div className="grid grid-cols-2 gap-3">
          <Button variant="ghost" onClick={() => leave("/connexion")}>{t("Passer", "Skip")}</Button>
          <Button onClick={() => setI(i + 1)}>{t("Suivant", "Next")}</Button>
        </div>
      ) : (
        <div className="grid gap-3">
          <Button onClick={() => leave("/inscription")}>{t("Créer mon compte", "Create my account")}</Button>
          <Button variant="ghost" onClick={() => leave("/connexion")}>{t("J'ai déjà un compte", "I already have an account")}</Button>
          <Link href="/aide" className="inline-flex min-h-11 items-center justify-center font-semibold text-primary-strong underline underline-offset-4">{t("Questions fréquentes", "Common questions")}</Link>
        </div>
      )}
    </div>
  );
}
