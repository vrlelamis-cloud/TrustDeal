import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Meet } from "@/components/meet";
import { canMeet } from "@/lib/status";
import { i18n, load, requireUser } from "@/server/page";
import { getTransaction } from "@/server/services/transactions";

export const metadata = { title: "Rencontre" };
/** Écran entier, sans menu : le sceau doit toucher le bord du téléphone. */
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/transactions/${id}/rencontre`);
  const { t } = await i18n();
  const d = await load(getTransaction(user, id));
  if (!canMeet(d.status)) redirect(`/transactions/${id}`);
  const u = `/transactions/${id}`, buyer = d.role === "BUYER";
  const next = buyer
    ? d.status === "SHIPPED" || d.payTiming ? { href: `${u}/reception`, label: t("Même code, je vérifie le produit", "Same code, check the item") } : { href: u, label: t("Même code, revenir à la vente", "Same code, back to the deal") }
    : d.status === "SHIPMENT_AUTHORIZED" && !d.payTiming ? { href: `${u}/livraison`, label: t("Même code, déclarer la remise", "Same code, declare the handover") } : { href: u, label: t("Même code, revenir à la vente", "Same code, back to the deal") };
  return (
    <main id="contenu" className={`${buyer ? "as-buyer" : "as-seller"} mx-auto flex min-h-[calc(100dvh-2.25rem)] max-w-md flex-col overflow-hidden`}>
      <header className="px-5 pt-3">
        <Link href={u} className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-full pr-3 pl-1 font-semibold text-soft hover:text-ink"><ChevronLeft className="size-5" aria-hidden />{d.product.name}</Link>
        <h1 className="mb-2 text-[clamp(1.25rem,6.2vw,1.6rem)]">{t("Rapprochez vos téléphones", "Bring your phones together")}</h1>
      </header>
      <Meet id={id} seed={d.reference} role={d.role} next={next} direct={!!d.payTiming} />
    </main>
  );
}
