"use client";
import Link from "next/link";
import { createContext, useContext, useState, type ReactNode } from "react";
import type { FeePayer } from "@/generated/prisma/enums";
import { digits, formatXaf, spaced } from "@/lib/format";
import { computeBreakdown, MAX_PRICE_XAF, MIN_PRICE_XAF } from "@/lib/money";
import { Field } from "./form";
import { useI18n } from "./i18n-provider";
import { buttonClass } from "./ui";

/** Un seul prix pour toute la page d'accueil : écrit dans la pièce, il sert au calcul des frais et suit la personne jusqu'à sa vente. */
type Ctx = { text: string; set: (v: string) => void; price: number; valid: boolean; bps: number; payer: FeePayer };
const Price = createContext<Ctx>(null!);
export const usePrice = () => useContext(Price);
export function PriceProvider({ commissionBps, defaultFeePayer, children }: { commissionBps: number; defaultFeePayer: FeePayer; children: ReactNode }) {
  const [text, setText] = useState("50000");
  const price = Number(text), valid = price >= MIN_PRICE_XAF && price <= MAX_PRICE_XAF;
  return <Price value={{ text, set: (v) => setText(digits(v).slice(0, 8)), price, valid, bps: commissionBps, payer: defaultFeePayer }}>{children}</Price>;
}
export function useAmounts(payer?: FeePayer) {
  const p = usePrice();
  return p.valid ? computeBreakdown({ priceXaf: p.price, commissionBps: p.bps, feePayer: payer ?? p.payer }) : null;
}
export function useLimits() {
  const { t, lang } = useI18n();
  return `${t("Entre un prix entre", "Enter a price between")} ${formatXaf(MIN_PRICE_XAF, lang)} ${t("et", "and")} ${formatXaf(MAX_PRICE_XAF, lang)}`;
}

/** Garde le prix sur l'appareil, puis ouvre l'inscription : la vente est déjà commencée. */
export function StartDeal({ className = "" }: { className?: string }) {
  const { t } = useI18n();
  const { text, valid } = usePrice();
  const keep = () => { try { const d = JSON.parse(localStorage.getItem("td_draft") ?? "null"); if (valid && !d?.name) localStorage.setItem("td_draft", JSON.stringify({ price: text })); } catch { /* stockage bloqué */ } };
  return <Link href="/inscription?next=/transactions/nouvelle" onClick={keep} className={buttonClass("primary", className)}>{t("Créer ma vente", "Create my deal")}</Link>;
}
export function SharedPrice({ value }: { value?: "title" }) {
  const { lang } = useI18n();
  const { price, valid } = usePrice();
  return value ? <span className="amount">{valid ? formatXaf(price, lang) : "…"}</span> : null;
}

/** Les trois façons de payer la commission, côte à côte. Même calcul que le serveur (lib/money), avec le taux enregistré dans l'administration. */
export function FeeLedger() {
  const { t, lang } = useI18n();
  const { text, set, valid } = usePrice();
  const rows = [[useAmounts("BUYER"), t("L'acheteur", "The buyer")], [useAmounts("SELLER"), t("Le vendeur", "The seller")], [useAmounts("SPLIT"), t("Moitié-moitié", "Half each")]] as const;
  const limits = useLimits(), pays = t("L'acheteur paie", "The buyer pays"), gets = t("Le vendeur reçoit", "The seller receives");
  const money = (v?: number) => (v === undefined ? "–" : spaced(String(v)));
  return (
    <div className="grid gap-6">
      <div className="max-w-xs"><Field label={t("Prix du produit", "Item price")} inputMode="numeric" suffix="FCFA" value={spaced(text)} onChange={(e) => set(e.target.value)} error={text && !valid ? limits : undefined} /></div>
      {/* Étroit ou texte agrandi : chaque ligne devient un petit bloc, avec le nom des montants */}
      <div className="@container border-y-2 border-ink" aria-live="polite"><table className="w-full text-left @max-[19rem]:block">
        <thead className="@max-[19rem]:sr-only"><tr className="border-b border-line align-bottom text-soft"><th scope="col" className="py-3 pr-2 font-medium">{t("Qui paie la commission ?", "Who pays the fee?")}</th><th scope="col" className="w-[30%] py-3 pl-2 text-right font-medium">{pays}</th><th scope="col" className="w-[30%] py-3 pl-2 text-right font-medium">{gets}</th></tr></thead>
        <tbody className="divide-y divide-line @max-[19rem]:block">{rows.map(([a, who]) => (
          <tr key={who} className="align-baseline @max-[19rem]:block @max-[19rem]:py-3"><th scope="row" className="py-4 pr-2 font-semibold @max-[19rem]:block @max-[19rem]:py-0">{who}</th>
            {([[pays, a?.totalPaidXaf, "text-buyer-ink"], [gets, a?.sellerNetXaf, "text-safe-ink"]] as const).map(([label, v, tone]) => <td key={label} className={`amount py-4 pl-2 text-right text-[1.1rem] sm:text-2xl @max-[19rem]:block @max-[19rem]:py-1 @max-[19rem]:pl-0 @max-[19rem]:text-left ${tone}`}><span className="hidden font-sans text-base font-normal text-soft @max-[19rem]:block" aria-hidden>{label}</span>{money(v)}</td>)}</tr>))}</tbody>
      </table></div>
      <p className="-mt-3 text-soft">{t("Montants en FCFA, hors frais de livraison.", "Amounts in FCFA, delivery not included.")} {lang === "en" ? "Fee" : "Commission"} : <b className="amount text-ink">{money(rows[0][0]?.commissionXaf)}</b>.</p>
    </div>
  );
}
