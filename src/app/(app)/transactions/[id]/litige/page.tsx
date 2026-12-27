import { redirect } from "next/navigation";
import { DisputeForm } from "@/components/deal-actions";
import { Card, Notice, PageTitle } from "@/components/ui";
import { i18n, load, requireUser } from "@/server/page";
import { getTransaction } from "@/server/services/transactions";

export const metadata = { title: "Ouvrir un litige" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/transactions/${id}/litige`);
  const { t } = await i18n();
  const d = await load(getTransaction(user, id));
  if (d.status !== "SHIPPED" && d.status !== "SHIPMENT_AUTHORIZED") redirect(`/transactions/${id}`);
  return (
    <div className="grid gap-4">
      <PageTitle back={`/transactions/${id}`} backLabel={t("Transaction", "Deal")} title={t("Signaler un problème", "Report a problem")}>{d.product.name}</PageTitle>
      <Notice title={t("L'argent sera bloqué", "The money will be held")}>{t("Personne n'est payé tant que l'équipe n'a pas tranché. Ouvrir un litige ne fait pas baisser ton TrustScore.", "Nobody is paid until the team decides. Opening a dispute does not lower your TrustScore.")}</Notice>
      <Card><DisputeForm id={id} shipped={d.status === "SHIPPED"} /></Card>
    </div>
  );
}
