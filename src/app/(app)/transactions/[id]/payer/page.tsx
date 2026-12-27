import { redirect } from "next/navigation";
import { PayForm } from "@/components/deal-actions";
import { Breakdown } from "@/components/deal";
import { Card, Notice, PageTitle } from "@/components/ui";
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
    <div className="grid gap-4">
      <PageTitle back={`/transactions/${id}`} backLabel={t("Transaction", "Deal")} title={t("Paiement", "Payment")}>{d.product.name}</PageTitle>
      {failed && <Notice tone="red" title={t("Le dernier essai n'a pas abouti", "The last attempt did not go through")}>{t("Tu peux réessayer.", "You can try again.")}</Notice>}
      <Card><Breakdown a={d} lang={lang} t={t} view="BUYER" /></Card>
      <Card><PayForm id={id} amount={d.totalPaidXaf} demo={demo} /></Card>
    </div>
  );
}
