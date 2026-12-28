import Link from "next/link";
import { Package } from "lucide-react";
import type { FeePayer } from "@/generated/prisma/enums";
import { formatDate, formatXaf } from "@/lib/format";
import type { Lang, T } from "@/lib/i18n";
import type { TransactionListItem } from "@/server/services/transactions";
import { DealSeal } from "./seal";
import { Rows, StatusPill } from "./ui";

export function Photo({ id, token, alt = "", className = "", first }: { id: string | null; token?: string; alt?: string; className?: string; first?: boolean }) {
  if (!id) return <span className={`grid place-items-center border border-line bg-sunken text-soft ${className}`}><Package className="size-7" aria-hidden /></span>;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/api/v1/files/${id}${token ? `?t=${token}` : ""}`} alt={alt} loading={first ? "eager" : "lazy"} fetchPriority={first ? "high" : undefined} decoding="async" className={`bg-sunken object-cover ${className}`} />;
}

/** Une ligne par vente : la photo dit quoi, le sceau dit où elle en est. */
export function DealItem({ d, lang, t }: { d: TransactionListItem; lang: Lang; t: T }) {
  return (
    <li className="@container group relative py-4"><div className="flex gap-3.5 @max-[16.5rem]:flex-wrap @max-[16.5rem]:justify-between">
      <Photo id={d.photoId} className="size-16 shrink-0 rounded-sheet" />
      <div className="min-w-0 flex-1 @max-[16.5rem]:order-last @max-[16.5rem]:basis-full">
        <p className="line-clamp-2 leading-snug font-bold text-balance">{d.product}</p>
        <p className="amount mt-0.5 text-lg leading-snug">{formatXaf(d.priceXaf, lang)}</p>
        <p className="mt-0.5 text-[0.95rem] text-soft">
          {d.role === "BUYER" ? t("Tu achètes à", "You are buying from") : d.buyer ? t("Tu vends à", "You are selling to") : t("Tu vends, aucun acheteur pour l'instant", "You are selling, no buyer yet")}{" "}
          <b className="font-semibold text-ink">{d.role === "BUYER" ? d.seller : d.buyer}</b>
        </p>
        <p className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1"><StatusPill status={d.status} lang={lang} direct={!!d.payTiming} /><span className="text-[0.95rem] text-soft">{formatDate(d.createdAt, lang)}</span></p>
      </div>
      <div className="flex shrink-0 flex-col items-center justify-between">
        <DealSeal seed={d.reference} status={d.status} timing={d.payTiming} mini className="size-14" />
        <Link href={`/transactions/${d.id}`} className="-mb-2 inline-flex min-h-11 items-center font-semibold underline decoration-line decoration-2 underline-offset-4 group-hover:decoration-ink after:absolute after:inset-0 after:rounded-sheet" aria-label={`${t("Détails", "Details")} : ${d.product}`}>{t("Détails", "Details")}</Link>
      </div>
    </div></li>
  );
}

type Amounts = { priceXaf: number; deliveryFeeXaf: number; commissionBps: number; commissionXaf: number; commissionBuyerXaf: number; totalPaidXaf: number; sellerNetXaf?: number; feePayer: FeePayer };
export function Breakdown({ a, lang, t, view }: { a: Amounts; lang: Lang; t: T; view: "BUYER" | "SELLER" | "ALL" }) {
  const rate = (a.commissionBps / 100).toLocaleString(lang === "en" ? "en-GB" : "fr-FR");
  const seller = a.commissionXaf - a.commissionBuyerXaf;
  const payer = a.feePayer === "BUYER" ? t("payée par l'acheteur", "paid by the buyer") : a.feePayer === "SELLER" ? t("payée par le vendeur", "paid by the seller") : t("partagée entre les deux", "shared by both");
  const rows: [React.ReactNode, React.ReactNode][] = [
    [t("Prix du produit", "Item price"), <span key="p" className="amount">{formatXaf(a.priceXaf, lang)}</span>],
    [t("Frais de livraison", "Delivery fee"), <span key="d" className="amount">{formatXaf(a.deliveryFeeXaf, lang)}</span>],
    ...(a.commissionXaf === 0 ? [] : [[<span key="k">{t("Commission", "Fee")} ({rate} %)<span className="block text-[0.95rem]">{payer}</span></span>, <span key="c" className="amount">{formatXaf(a.commissionXaf, lang)}</span>] as [React.ReactNode, React.ReactNode]]),
  ];
  if (view !== "SELLER" || a.feePayer !== "SELLER") rows.push([<b key="t" className="text-ink">{t("Total payé par l'acheteur", "Total paid by the buyer")}</b>, <span key="tv" className="amount text-xl text-buyer-ink">{formatXaf(a.totalPaidXaf, lang)}</span>]);
  if (view !== "BUYER" && a.commissionXaf > 0 && a.sellerNetXaf !== undefined)
    rows.push([<span key="n"><b className="text-ink">{t("Le vendeur reçoit", "The seller receives")}</b>{seller > 0 && <span className="block text-[0.95rem]">{t("après", "after")} {formatXaf(seller, lang)} {t("de commission", "fee")}</span>}</span>, <span key="nv" className="amount text-xl text-safe-ink">{formatXaf(a.sellerNetXaf, lang)}</span>]);
  return <Rows items={rows} />;
}
/** Score de l'autre personne. Couleur neutre : le vert ferait passer un score faible pour une garantie. Pas de lien : /trustscore montre son propre score. */
export const ScoreBadge = ({ score }: { score: number }) => (
  <span className="amount inline-flex items-center rounded-[0.3rem] bg-sunken px-2.5 py-1 text-[0.95rem]">TrustScore {score}/100</span>
);
