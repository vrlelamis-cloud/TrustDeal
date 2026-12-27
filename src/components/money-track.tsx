import type { TransactionStatus } from "@/generated/prisma/enums";
import type { T } from "@/lib/i18n";

/** Répond à la question que tout le monde se pose : « Où est l'argent ? » */
type Place = "buyer" | "moving" | "held" | "seller" | "blocked";
const PLACE: Record<TransactionStatus, Place> = {
  AWAITING_BUYER: "buyer", AWAITING_PAYMENT: "buyer", PAYMENT_PROCESSING: "moving", PAYMENT_CONFIRMED: "held", SHIPMENT_AUTHORIZED: "held",
  SHIPPED: "held", RECEIVED: "held", DISPUTED: "blocked", PAYOUT_CONFIRMED: "seller", CANCELLED: "buyer", REFUNDED: "buyer",
};
const X: Record<Place, number> = { buyer: 0, moving: 25, held: 50, blocked: 50, seller: 100 };

export function MoneyTrack({ status, t, amount }: { status: TransactionStatus; t: T; amount: string }) {
  const place = PLACE[status];
  const text: Record<Place, string> = {
    buyer: status === "REFUNDED" ? t("L'argent a été rendu à l'acheteur.", "The money was returned to the buyer.") : t("L'argent est chez l'acheteur. Rien n'a été payé.", "The money is with the buyer. Nothing has been paid."),
    moving: t("Le paiement est en cours de vérification.", "The payment is being checked."),
    held: status === "RECEIVED" ? t("Le versement au vendeur est en cours.", "The payout to the seller is in progress.") : t("L'argent est gardé par le partenaire de paiement jusqu'à la réception.", "The payment partner holds the money until delivery."),
    blocked: t("L'argent est bloqué le temps de régler le litige.", "The money is on hold while the dispute is settled."),
    seller: t("L'argent a été versé au vendeur.", "The money was paid to the seller."),
  };
  const coin = place === "blocked" ? "bg-alert" : place === "buyer" || place === "moving" ? "bg-[#1456d9]" : "bg-[#16a34a]";
  return (
    <div className="rounded-[1.25rem] bg-hero px-5 pt-5 pb-4 text-white">
      <p className="flex items-baseline justify-between gap-3">
        <span className="font-semibold">{t("Où est l'argent ?", "Where is the money?")}</span>
        <span className="amount text-xl">{amount}</span>
      </p>
      <div className="relative mx-3 mt-6 h-3" aria-hidden>
        <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded bg-white/25" />
        <div className="absolute left-0 top-1/2 h-1 -translate-y-1/2 rounded bg-white transition-[width] duration-700" style={{ width: `${X[place]}%` }} />
        {[0, 50, 100].map((x) => <span key={x} className="absolute top-1/2 size-3 -translate-1/2 rounded-full bg-white" style={{ left: `${x}%` }} />)}
        <span className="absolute top-1/2 -translate-1/2 transition-[left] duration-700" style={{ left: `${X[place]}%` }}>
          <span className={`grid size-10 place-items-center rounded-full border-[3px] border-white text-xs font-bold ${coin} ${place === "moving" || status === "RECEIVED" ? "coin-hold" : ""}`}>F</span>
        </span>
      </div>
      <div className="mt-5 grid grid-cols-3 text-[0.95rem] font-semibold" aria-hidden>
        <span>{t("Acheteur", "Buyer")}</span>
        <span className="text-center">{t("Partenaire", "Partner")}</span>
        <span className="text-right">{t("Vendeur", "Seller")}</span>
      </div>
      <p className="mt-3 border-t border-white/20 pt-3">{text[place]}</p>
    </div>
  );
}
