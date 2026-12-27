import { LockKeyhole, Store, UserRound } from "lucide-react";
import type { TransactionStatus } from "@/generated/prisma/enums";
import type { T } from "@/lib/i18n";
import { Rolling, Rosette } from "./trust-shield";

/** Répond à la question que tout le monde se pose : « Où est l'argent ? » */
type Place = "buyer" | "moving" | "held" | "seller" | "blocked";
const PLACE: Record<TransactionStatus, Place> = {
  AWAITING_BUYER: "buyer", AWAITING_PAYMENT: "buyer", PAYMENT_PROCESSING: "moving", PAYMENT_CONFIRMED: "held", SHIPMENT_AUTHORIZED: "held",
  SHIPPED: "held", RECEIVED: "held", DISPUTED: "blocked", PAYOUT_CONFIRMED: "seller", CANCELLED: "buyer", REFUNDED: "buyer",
};
const X: Record<Place, number> = { buyer: 0, moving: 25, held: 50, blocked: 50, seller: 100 };
/** La pièce est toujours en or, comme dans le logo. Seul son bord change : rouge quand un litige la bloque. */
const RIM = (place: Place) => (place === "blocked" ? "border-alert" : "border-white");

/** `next` : la suite, pour quelqu'un qui découvre TrustDeal par un lien d'invitation. */
export function MoneyTrack({ status, t, amount, next }: { status: TransactionStatus; t: T; amount: string; next?: string }) {
  const place = PLACE[status], x = X[place];
  const text: Record<Place, string> = {
    buyer: status === "REFUNDED" ? t("L'argent a été rendu à l'acheteur.", "The money was returned to the buyer.") : t("L'argent est chez l'acheteur. Rien n'a été payé.", "The money is with the buyer. Nothing has been paid."),
    moving: t("Le paiement est en cours de vérification.", "The payment is being checked."),
    held: status === "RECEIVED" ? t("Le versement au vendeur est en cours.", "The payout to the seller is in progress.") : t("L'argent est gardé par le partenaire de paiement jusqu'à la réception.", "The payment partner holds the money until delivery."),
    blocked: t("L'argent est bloqué le temps de régler le litige.", "The money is on hold while the dispute is settled."),
    seller: t("L'argent a été versé au vendeur.", "The money was paid to the seller."),
  };
  const stops = [[UserRound, t("Acheteur", "Buyer")], [LockKeyhole, t("Partenaire", "Partner")], [Store, t("Vendeur", "Seller")]] as const;
  return (
    <div className="hero rounded-[1.75rem] px-5 pt-5 pb-4 shadow-lift">
      <Rosette turn={x / 25} className="-top-28 -right-28 size-80" />
      <p className="font-semibold text-mist">{t("Où est l'argent ?", "Where is the money?")}</p>
      <p className="amount mt-0.5"><Rolling text={amount} max={2} /></p>
      <div className="relative mx-6 mt-6 h-12" aria-hidden>
        <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded bg-white/20" />
        <div className="absolute inset-x-0 top-1/2 -mt-0.5 h-1 origin-left transition-transform duration-700 ease-settle" style={{ transform: `scaleX(${x / 100})` }}><div className="grow-x h-1 bg-white" /></div>
        {stops.map(([Icon, label], i) => <span key={label} className="absolute top-1/2 grid size-9 -translate-1/2 place-items-center rounded-full bg-navy-2 text-mist" style={{ left: `${i * 50}%` }}><Icon className="size-4.5" strokeWidth={2.4} /></span>)}
        <div className="absolute inset-0 transition-transform duration-700 ease-settle" style={{ transform: `translateX(${x}%)` }}>
          <div className="from-start absolute inset-0" style={{ "--x": x } as React.CSSProperties}>
            <span className="absolute top-1/2 left-0 grid size-12 -translate-1/2 place-items-center">
              {(place === "held" || place === "seller") && <span className="ripple absolute inset-0 rounded-full border-2 border-[var(--coin)] [animation-delay:1s]" />}
              <span className={`grid size-12 place-items-center rounded-full border-[3px] bg-[var(--coin)] text-lg font-bold text-navy shadow-lg transition-colors duration-500 ${RIM(place)} ${place === "moving" || status === "RECEIVED" ? "beat" : ""}`}>F</span>
            </span>
          </div>
        </div>
      </div>
      <div className="mt-2 grid grid-cols-3 text-[0.95rem] font-semibold" aria-hidden>
        {stops.map(([, label], i) => <span key={label} className={["", "text-center", "text-right"][i]}>{label}</span>)}
      </div>
      <p key={place} className="enter mt-3 border-t border-white/20 pt-3">{text[place]}</p>
      {next && <p className="mt-1.5 text-mist">{next}</p>}
    </div>
  );
}

/** Version courte pour les listes : même trajet, sans texte (la pastille de statut le dit). */
export function MiniTrack({ status }: { status: TransactionStatus }) {
  const place = PLACE[status], x = X[place];
  return (
    <span className="relative mx-1.5 block h-3" aria-hidden>
      <span className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 rounded bg-line" />
      <span className={`absolute inset-x-0 top-1/2 -mt-px h-0.5 origin-left ${place === "blocked" ? "bg-alert" : x > 25 ? "bg-safe" : "bg-primary"}`} style={{ transform: `scaleX(${x / 100})` }} />
      {[0, 50, 100].map((p) => <span key={p} className={`absolute top-1/2 size-2 -translate-1/2 rounded-full ${p <= x ? (place === "blocked" ? "bg-alert" : x > 25 ? "bg-safe" : "bg-primary") : "bg-line"}`} style={{ left: `${p}%` }} />)}
      <span className={`absolute top-1/2 size-4 -translate-1/2 rounded-full border-[3px] bg-[var(--coin)] ${place === "blocked" ? "border-alert" : x > 25 ? "border-confirm" : "border-primary"}`} style={{ left: `${x}%` }} />
    </span>
  );
}
