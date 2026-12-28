import { Check, X } from "lucide-react";
import type { TransactionStatus } from "@/generated/prisma/enums";
import { formatDateTime } from "@/lib/format";
import type { Lang, T } from "@/lib/i18n";
import { statusLabel } from "@/lib/labels";
import type { TransactionDetail } from "@/server/services/transactions";

export function Timeline({ d, lang, t }: { d: TransactionDetail; lang: Lang; t: T }) {
  const at = (s: TransactionStatus) => [...d.events].reverse().find((e) => e.toStatus === s)?.createdAt;
  const created: [string, Date | undefined] = [t("Transaction créée", "Deal created"), at("AWAITING_BUYER")], agreed: [string, Date | undefined] = [t("Invitation acceptée", "Invitation accepted"), d.buyerAcceptedTermsAt ?? undefined];
  const sent: [string, Date | undefined] = [t("Envoi déclaré", "Shipment declared"), d.delivery?.shippedAt], got: [string, Date | undefined] = [t("Produit vérifié par l'acheteur", "Item checked by the buyer"), d.delivery?.receivedAt ?? undefined];
  const said: [string, Date | undefined] = [t("Paiement déclaré par l'acheteur", "Payment declared by the buyer"), d.declaredAt ?? undefined], money: [string, Date | undefined] = [t("Argent reçu, dit le vendeur", "Money received, says the seller"), d.sellerPaidAt ?? undefined];
  const ship = d.deliveryMethod === "HAND_DELIVERY" ? [] : [sent];
  const steps: [string, Date | undefined][] = d.payTiming === "ON_DELIVERY" ? [created, agreed, ...ship, got, said, ...(d.status === "COMPLETED" && !d.sellerPaidAt ? [[t("Vente terminée", "Deal complete"), at("COMPLETED")] as [string, Date | undefined]] : [money])]
    : d.payTiming ? [created, agreed, said, money, ...ship, got] : [
    [t("Transaction créée", "Deal created"), at("AWAITING_BUYER")],
    [t("Invitation acceptée", "Invitation accepted"), d.buyerAcceptedTermsAt ?? undefined],
    [t("Paiement confirmé", "Payment confirmed"), at("PAYMENT_CONFIRMED")],
    [t("Expédition", "Shipped"), d.delivery?.shippedAt],
    [t("Réception", "Received"), d.delivery?.receivedAt ?? undefined],
    [t("Versement confirmé", "Seller paid"), at("PAYOUT_CONFIRMED")],
  ];
  const stopped = d.status === "CANCELLED" || d.status === "REFUNDED";
  const shown = stopped ? [...steps.filter(([, x]) => x), [statusLabel(d.status, !!d.payTiming, lang), at(d.status)] as [string, Date | undefined]] : steps;
  return (
    <ol>
      {shown.map(([label, date], i) => {
        const last = i === shown.length - 1, bad = stopped && last, delay = { animationDelay: `${i * 110}ms` };
        const now = !stopped && !date && (i === 0 || !!shown[i - 1][1]);
        return (
          <li key={label} className="relative flex gap-3.5 pb-5 last:pb-0">
            {!last && <span className="absolute top-7 bottom-0 left-[0.8rem] w-0.5 bg-line" aria-hidden>{shown[i + 1][1] && <span className="grow-y block h-full bg-safe" style={delay} />}</span>}
            <span style={delay} className={`${date ? "pop" : ""} relative z-10 grid size-7 shrink-0 place-items-center rounded-full ${bad ? "bg-alert text-white" : date ? "bg-safe text-white" : now ? "border-[3px] border-primary-strong bg-surface" : "border-2 border-field bg-surface"}`}>{now && <span className="ripple absolute -inset-1.5 rounded-full border-2 border-primary-strong" aria-hidden />}{bad ? <X className="size-4" /> : date && <Check className="size-4" strokeWidth={3} />}</span>
            <span className="pt-0.5"><span className={`font-semibold ${date ? "" : "text-soft"}`}>{label}</span><span className="block text-[0.95rem] text-soft">{date ? formatDateTime(date, lang) : t("À venir", "To come")}</span></span>
          </li>
        );
      })}
    </ol>
  );
}
export function EventLog({ d, lang, t }: { d: TransactionDetail; lang: Lang; t: T }) {
  const who = { SELLER: t("Vendeur", "Seller"), BUYER: t("Acheteur", "Buyer"), ADMIN: "TrustDeal", SYSTEM: t("Système", "System"), PROVIDER: t("Partenaire de paiement", "Payment partner") };
  return (
    <details className="mt-5 border-t border-line pt-2">
      <summary className="flex min-h-11 items-center font-semibold ">{t("Historique complet", "Full history")} ({d.events.length})</summary>
      <ul className="divide-y divide-line">
        {d.events.map((e) => <li key={e.id} className="py-2.5"><p className="font-semibold">{statusLabel(e.toStatus, !!d.payTiming, lang)}</p><p className="text-[0.95rem] text-soft">{who[e.by as keyof typeof who]}, {formatDateTime(e.createdAt, lang)}{e.note ? `. ${e.note}` : ""}</p></li>)}
      </ul>
    </details>
  );
}
