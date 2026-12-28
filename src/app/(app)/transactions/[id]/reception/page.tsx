import { redirect } from "next/navigation";
import { ReceiveForm } from "@/components/deal-actions";
import { ButtonLink, PageTitle, Section } from "@/components/ui";
import { formatXaf } from "@/lib/format";
import { i18n, load, requireUser } from "@/server/page";
import { getTransaction } from "@/server/services/transactions";

export const metadata = { title: "Confirmer la réception" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/transactions/${id}/reception`);
  const { t, lang } = await i18n();
  const d = await load(getTransaction(user, id));
  if (d.role !== "BUYER" || !(d.status === "SHIPPED" || (d.payTiming && d.status === "SHIPMENT_AUTHORIZED" && d.deliveryMethod === "HAND_DELIVERY"))) redirect(`/transactions/${id}`);
  return (
    <div className="as-buyer grid gap-5">
      <PageTitle back={`/transactions/${id}`} backLabel={t("Transaction", "Deal")} title={t("As-tu tout vérifié ?", "Have you checked everything?")}>{d.product.name}</PageTitle>
      <Section title={t("Ce que vous aviez convenu", "What you agreed")} className="-mt-2"><p className="mt-2 whitespace-pre-line">{d.receiptConditions}</p></Section>
      {d.payTiming === "ON_DELIVERY" && <Section title={t("Tu paies maintenant", "You pay now")}><p className="amount mt-2 text-2xl">{formatXaf(d.totalPaidXaf, lang)}</p>{d.payTo && <p className="mt-1 break-words">{d.payTo}</p>}</Section>}
      <ReceiveForm id={id} seed={d.reference} timing={d.payTiming} />
      <ButtonLink variant="ghost" href={`/transactions/${id}/litige`}>{t("Il y a un problème", "There is a problem")}</ButtonLink>
    </div>
  );
}
