"use client";
import { useState } from "react";
import type { FeePayer } from "@/generated/prisma/enums";
import { digits, formatXaf, spaced } from "@/lib/format";
import { computeBreakdown, MAX_PRICE_XAF, MIN_PRICE_XAF } from "@/lib/money";
import { Choices, Field } from "./form";
import { useI18n } from "./i18n-provider";

/** Même calcul que le serveur (lib/money), avec le taux enregistré dans l'administration. */
export function FeeCalculator({ commissionBps, defaultFeePayer }: { commissionBps: number; defaultFeePayer: FeePayer }) {
  const { t, lang } = useI18n();
  const [price, setPrice] = useState("50000"), [feePayer, setFeePayer] = useState<FeePayer>(defaultFeePayer);
  const n = Number(price), valid = n >= MIN_PRICE_XAF && n <= MAX_PRICE_XAF;
  const a = valid ? computeBreakdown({ priceXaf: n, commissionBps, feePayer }) : null;
  const money = (v?: number) => (v === undefined ? "–" : formatXaf(v, lang));
  return (
    <div className="panel grid gap-5 p-5 sm:p-7">
      <Field label={t("Prix du produit", "Item price")} inputMode="numeric" suffix="FCFA" value={spaced(price)} onChange={(e) => setPrice(digits(e.target.value))}
        error={price && !valid ? `${t("Entre un prix entre", "Enter a price between")} ${formatXaf(MIN_PRICE_XAF, lang)} ${t("et", "and")} ${formatXaf(MAX_PRICE_XAF, lang)}` : undefined} />
      <Choices<FeePayer> legend={t("Qui paie la commission ?", "Who pays the fee?")} value={feePayer} onChange={setFeePayer}
        options={[{ value: "BUYER", label: t("L'acheteur", "The buyer") }, { value: "SELLER", label: t("Le vendeur", "The seller") }, { value: "SPLIT", label: t("Moitié-moitié", "Half each") }]} />
      <dl className="grid gap-4 border-t border-line pt-5 sm:grid-cols-2" aria-live="polite">
        <div><dt className="text-soft">{t("L'acheteur paie", "The buyer pays")}</dt><dd className="amount text-3xl text-primary-strong">{money(a?.totalPaidXaf)}</dd></div>
        <div><dt className="text-soft">{t("Le vendeur reçoit", "The seller receives")}</dt><dd className="amount text-3xl text-safe-ink">{money(a?.sellerNetXaf)}</dd></div>
        <div className="flex flex-wrap justify-between gap-x-4 sm:col-span-2"><dt className="text-soft">{t("Commission TrustDeal", "TrustDeal fee")} ({(commissionBps / 100).toLocaleString(lang === "en" ? "en-GB" : "fr-FR")} %)</dt><dd className="amount">{money(a?.commissionXaf)}</dd></div>
      </dl>
    </div>
  );
}
