import type { TransactionStatus } from "@/generated/prisma/enums";
import type { T } from "@/lib/i18n";
import { SEAL, type Place } from "@/lib/seal";
import { DealSeal } from "./seal";

/** Répond à la question que tout le monde se pose : « Où est l'argent ? » */
export function whereIsTheMoney(status: TransactionStatus, t: T) {
  const text: Record<Place, string> = {
    buyer: status === "REFUNDED" ? t("L'argent a été rendu à l'acheteur.", "The money was returned to the buyer.") : t("L'argent est chez l'acheteur. Rien n'a été payé.", "The money is with the buyer. Nothing has been paid."),
    moving: t("Le paiement est en cours de vérification.", "The payment is being checked."),
    held: status === "RECEIVED" ? t("Le versement au vendeur est en cours.", "The payout to the seller is in progress.") : t("L'argent est chez le partenaire de paiement.", "The money is with the payment partner."),
    blocked: t("L'argent est bloqué le temps de régler le litige.", "The money is on hold while the dispute is settled."),
    seller: t("L'argent a été versé au vendeur.", "The money was paid to the seller."),
  };
  return text[SEAL[status].place];
}

type Person = { name: string; you?: boolean };
/**
 * Le sceau de la vente, à l'endroit exact où elle en est : l'acheteur à gauche, le vendeur à droite, la pièce là où est l'argent.
 * `next` : la suite, pour quelqu'un qui découvre TrustDeal par un lien d'invitation.
 */
export function DealHeader({ seed, status, t, amount, buyer, seller, next }: { seed: string; status: TransactionStatus; t: T; amount: string; buyer: Person | null; seller: Person; next?: string }) {
  const who = (label: string, p: Person | null, side: string, tone: string) => (
    <div className={`min-w-0 max-w-[38%] leading-snug ${side}`}><p className={`text-[0.95rem] font-semibold ${tone}`}>{label}</p><p className="truncate font-semibold max-sm:text-[0.95rem]">{p ? (p.you ? t("Toi", "You") : p.name) : t("En attente", "Waiting")}</p></div>
  );
  return (
    <section className="panel overflow-hidden max-sm:-mx-4 max-sm:rounded-none max-sm:border-x-0">
      {/* Téléphone : sceau compact entre les deux noms, pour que l'action suivante reste visible sans défiler */}
      <div className="relative isolate overflow-hidden px-4 pt-3 pb-3 sm:px-5 sm:pt-3.5 sm:pb-7">
        <div className="flex justify-between gap-6">{who(t("Acheteur", "Buyer"), buyer, "", "text-buyer-ink")}{who(t("Vendeur", "Seller"), seller, "text-right", "text-safe-ink")}</div>
        <DealSeal seed={seed} status={status} ground intro className="relative -z-10 mx-auto -mt-10 block size-[clamp(8.5rem,23svh,11rem)] sm:-mt-4 sm:size-62" />
      </div>
      <div className="border-t border-line px-4 pt-3 pb-3.5 sm:px-5 sm:pt-3.5 sm:pb-5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3"><h2 className="text-lg sm:text-xl">{t("Où est l'argent ?", "Where is the money?")}</h2><p className="amount text-[1.35rem] leading-tight sm:text-2xl">{amount}</p></div>
        <p key={status} className="enter mt-0.5 text-soft text-pretty sm:mt-1">{whereIsTheMoney(status, t)}</p>
        {next && <p className="mt-2 text-soft text-pretty">{next}</p>}
      </div>
    </section>
  );
}
