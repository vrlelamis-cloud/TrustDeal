import { redirect } from "next/navigation";
import { DisputeForm } from "@/components/deal-actions";
import { Notice, PageTitle } from "@/components/ui";
import { canTransition } from "@/lib/status";
import { i18n, load, requireUser } from "@/server/page";
import { getTransaction } from "@/server/services/transactions";

export const metadata = { title: "Ouvrir un litige" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/transactions/${id}/litige`);
  const { t } = await i18n();
  const d = await load(getTransaction(user, id));
  if (!canTransition(d.status, "DISPUTED", d.role, d.payTiming)) redirect(`/transactions/${id}`);
  return (
    <div className="grid gap-6">
      <PageTitle back={`/transactions/${id}`} backLabel={t("Transaction", "Deal")} title={t("Signaler un problème", "Report a problem")}>{d.product.name}</PageTitle>
      {d.payTiming ? <Notice tone="amber" title={t("Ce que l'équipe peut faire", "What the team can do")}>{t("Examiner les preuves, donner un avis et suspendre un compte. Elle ne peut pas rendre l'argent : tu as payé la personne directement. En cas d'arnaque, contacte aussi ton opérateur et la police.", "Review the evidence, give an opinion and suspend an account. It cannot return money: you paid the person directly. If it is a scam, also contact your operator and the police.")}</Notice> : <Notice title={t("L'argent sera bloqué", "The money will be held")}>{t("Personne n'est payé tant que l'équipe n'a pas tranché. Ouvrir un litige ne fait pas baisser ton TrustScore.", "Nobody is paid until the team decides. Opening a dispute does not lower your TrustScore.")}</Notice>}
      <DisputeForm id={id} direct={!!d.payTiming} shipped={d.status === "SHIPPED" || d.status === "RECEIVED" || (!!d.payTiming && d.deliveryMethod === "HAND_DELIVERY" && d.status === "SHIPMENT_AUTHORIZED")} />
    </div>
  );
}
