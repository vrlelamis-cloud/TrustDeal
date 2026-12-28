import { redirect } from "next/navigation";
import { PayForm } from "@/components/deal-actions";
import { Breakdown } from "@/components/deal";
import { DealSeal } from "@/components/seal";
import { Notice, PageTitle, Section } from "@/components/ui";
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
