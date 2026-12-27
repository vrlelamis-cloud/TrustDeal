import { redirect } from "next/navigation";
import { ReceiveForm } from "@/components/deal-actions";
import { ButtonLink, Card, Notice, PageTitle } from "@/components/ui";
import { i18n, load, requireUser } from "@/server/page";
import { getTransaction } from "@/server/services/transactions";

export const metadata = { title: "Confirmer la réception" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/transactions/${id}/reception`);
  const { t } = await i18n();
  const d = await load(getTransaction(user, id));
  if (d.role !== "BUYER" || d.status !== "SHIPPED") redirect(`/transactions/${id}`);
  return (
    <div className="grid gap-4">
      <PageTitle back={`/transactions/${id}`} backLabel={t("Transaction", "Deal")} title={t("As-tu tout vérifié ?", "Have you checked everything?")}>{d.product.name}</PageTitle>
      <Card><h2 className="text-xl">{t("Ce que vous aviez convenu", "What you agreed")}</h2><p className="mt-2 whitespace-pre-line">{d.receiptConditions}</p></Card>
      <Notice tone="amber" title={t("Cette action est définitive", "This cannot be undone")}>{t("Le vendeur sera payé et tu ne pourras plus ouvrir de litige.", "The seller will be paid and you will no longer be able to open a dispute.")}</Notice>
      <ReceiveForm id={id} />
      <ButtonLink variant="ghost" href={`/transactions/${id}/litige`}>{t("Il y a un problème", "There is a problem")}</ButtonLink>
    </div>
  );
}
