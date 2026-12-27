import { Check, Loader2, X } from "lucide-react";
import { notFound } from "next/navigation";
import { PaymentWatcher } from "@/components/deal-actions";
import { ButtonLink, Card, Rows } from "@/components/ui";
import { isDemoMode } from "@/lib/env";
import { formatDateTime, formatXaf } from "@/lib/format";
import { METHOD, pick } from "@/lib/labels";
import { isUuid } from "@/server/api";
import { i18n, load, requireUser } from "@/server/page";
import { getPayment } from "@/server/services/payments";
import { getTransaction } from "@/server/services/transactions";

export const metadata = { title: "Résultat du paiement" };
export default async function Page({ params }: { params: Promise<{ id: string; paymentId: string }> }) {
  const { id, paymentId } = await params;
  if (!isUuid(paymentId)) notFound();
  const user = await requireUser(`/transactions/${id}`);
  const { t, lang } = await i18n();
  const p = await load(getPayment(user, paymentId));
  const d = await load(getTransaction(user, id));
  if (p.transactionId !== d.id || p.kind !== "COLLECTION") notFound();
  const pending = p.status === "PROCESSING" || p.status === "CREATED", ok = p.status === "CONFIRMED";
  return (
    <div className="grid gap-5">
      <div className="pt-4 text-center" role="status">
        <span className={`seal mx-auto grid size-20 place-items-center rounded-full text-white ${pending ? "bg-primary" : ok ? "bg-[#15803d]" : "bg-alert"}`}>{pending ? <Loader2 className="size-10 animate-spin" /> : ok ? <Check className="size-11" strokeWidth={3} /> : <X className="size-11" strokeWidth={3} />}</span>
        <h1 className="mt-4 text-3xl">{pending ? t("Vérification du paiement", "Checking the payment") : ok ? t("Paiement confirmé", "Payment confirmed") : t("Paiement non abouti", "Payment did not go through")}</h1>
        <p className="mx-auto mt-2 max-w-sm text-soft">{pending ? t("Nous attendons la réponse du partenaire de paiement. Tu peux fermer cette page.", "We are waiting for the payment partner. You can close this page.") : ok ? t("L'argent est gardé par le partenaire. Le vendeur peut expédier.", "The partner is holding the money. The seller can ship.") : t("Rien n'a été débité pour cet essai.", "Nothing was charged for this attempt.")}</p>
      </div>
      {pending && d.role === "BUYER" && <PaymentWatcher paymentId={p.id} simulate={p.isSandbox && isDemoMode()} />}
      <Card><Rows items={[[t("Montant", "Amount"), formatXaf(p.amountXaf, lang)], [t("Moyen", "Method"), p.method ? pick(METHOD[p.method], lang) : ""], [t("Référence", "Reference"), <span key="r" className="break-all">{p.providerRef ?? t("en attente", "pending")}</span>], [t("Date", "Date"), formatDateTime(p.confirmedAt ?? p.createdAt, lang)], ...(p.isSandbox ? [[t("Type", "Type"), t("Simulation, aucun argent réel", "Simulation, no real money")] as [string, string]] : [])]} /></Card>
      {p.status === "FAILED" && d.status === "AWAITING_PAYMENT" && d.role === "BUYER" && <ButtonLink href={`/transactions/${id}/payer`}>{t("Réessayer le paiement", "Try payment again")}</ButtonLink>}
      <ButtonLink variant={ok ? "primary" : "ghost"} href={`/transactions/${id}`}>{t("Voir la transaction", "View the deal")}</ButtonLink>
    </div>
  );
}
