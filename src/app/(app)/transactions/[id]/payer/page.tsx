import { redirect } from "next/navigation";
import { PayForm } from "@/components/deal-actions";
import { Breakdown } from "@/components/deal";
import { DealSeal } from "@/components/seal";
import { DeclarePayment } from "@/components/direct";
import { ButtonLink, Notice, PageTitle, Section } from "@/components/ui";
import { isDemoMode } from "@/lib/env";
import { i18n, load, requireUser } from "@/server/page";
import { getTransaction } from "@/server/services/transactions";

export const metadata = { title: "Paiement" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/transactions/${id}/payer`);
  const { t, lang } = await i18n();
  const d = await load(getTransaction(user, id));
  if (d.role !== "BUYER" || d.status !== "AWAITING_PAYMENT") redirect(`/transactions/${id}`);
  if (d.payTiming) return (
    <div className="as-buyer grid gap-6">
      <PageTitle back={`/transactions/${id}`} backLabel={t("Transaction", "Deal")} title={t("Payer le vendeur", "Pay the seller")}>{d.product.name}</PageTitle>
      <Notice tone="amber" title={t("Tu paies avant de voir le produit", "You are paying before seeing the item")}>{t("L'argent va directement au vendeur. TrustDeal ne le garde pas et ne pourra pas te le rendre. Si tu ne connais pas cette personne, demande plutôt à payer à la remise.", "The money goes straight to the seller. TrustDeal does not hold it and cannot return it. If you do not know this person, ask to pay on handover instead.")}</Notice>
      <Section title={t("À payer", "To pay")}><Breakdown a={d} lang={lang} t={t} view="BUYER" /><p className="mt-2 font-semibold">{t("Où payer", "Where to pay")}</p><p className="text-lg break-words">{d.payTo}</p><p className="mt-1 text-soft">{t("Vérifie que le nom affiché par ton opérateur est bien celui-ci.", "Check that the name shown by your operator matches.")}</p></Section>
      <Section title={t("Une fois payé", "Once paid")}><div className="mt-4"><DeclarePayment id={id} /></div></Section>
      <ButtonLink variant="ghost" href={`/transactions/${id}`}>{t("Je n'ai pas encore payé", "I have not paid yet")}</ButtonLink>
    </div>
  );
  const demo = isDemoMode();
  const failed = d.payments[0]?.status === "FAILED";
  return (
    <div className="as-buyer grid gap-7">
      <PageTitle back={`/transactions/${id}`} backLabel={t("Transaction", "Deal")} title={t("Paiement", "Payment")}>{d.product.name}</PageTitle>
      {failed && <Notice tone="red" title={t("Le dernier essai n'a pas abouti", "The last attempt did not go through")}>{t("Tu peux réessayer.", "You can try again.")}</Notice>}
      <div className="-mt-3 flex items-center gap-4"><DealSeal seed={d.reference} status={d.status} mini className="size-18 shrink-0" /><p>{t("L'argent est encore chez toi. Quand tu paies, il passe chez le partenaire, pas chez le vendeur.", "The money is still with you. When you pay, it goes to the partner, not to the seller.")}</p></div>
      <Section title={t("Ce que tu paies", "What you pay")}><Breakdown a={d} lang={lang} t={t} view="BUYER" /></Section>
      <PayForm id={id} amount={d.totalPaidXaf} demo={demo} />
    </div>
  );
}
