import Link from "next/link";
import { Package } from "lucide-react";
import type { FeePayer } from "@/generated/prisma/enums";
import { formatDate, formatXaf } from "@/lib/format";
import type { Lang, T } from "@/lib/i18n";
import type { TransactionListItem } from "@/server/services/transactions";
import { MiniTrack } from "./money-track";
import { Rows, StatusPill } from "./ui";

export function Photo({ id, token, alt = "", className = "" }: { id: string | null; token?: string; alt?: string; className?: string }) {
  if (!id) return <span className={`grid place-items-center bg-sunken text-soft ${className}`}><Package className="size-7" aria-hidden /></span>;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/api/v1/files/${id}${token ? `?t=${token}` : ""}`} alt={alt} loading="lazy" decoding="async" className={`bg-sunken object-cover ${className}`} />;
}

export function DealItem({ d, lang, t }: { d: TransactionListItem; lang: Lang; t: T }) {
  return (
    <li className="group relative py-4 first:pt-0 last:pb-0">
      <div className="flex gap-3.5">
        <Photo id={d.photoId} className="size-16 shrink-0 rounded-2xl transition-transform duration-300 group-hover:scale-105" />
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 leading-snug font-bold">{d.product}</p>
          <p className="amount mt-0.5 text-lg">{formatXaf(d.priceXaf, lang)}</p>
        </div>
      </div>
      <p className="mt-2.5 text-[0.95rem] text-soft">
        {t("Vendeur", "Seller")} <b className="text-ink">{d.role === "SELLER" ? t("toi", "you") : d.seller}</b>, {t("acheteur", "buyer")}{" "}
        <b className="text-ink">{d.role === "BUYER" ? t("toi", "you") : (d.buyer ?? t("pas encore", "none yet"))}</b>
        <span className="block">{t("Créée le", "Created")} {formatDate(d.createdAt, lang)}</span>
      </p>
      <div className="mt-3"><MiniTrack status={d.status} /></div>
      <div className="mt-2 flex items-center justify-between gap-3">
        <StatusPill status={d.status} lang={lang} />
        <Link href={`/transactions/${d.id}`} className="inline-flex min-h-11 items-center rounded-lg px-2 font-semibold text-primary-strong underline decoration-2 underline-offset-4 after:absolute after:inset-0 after:rounded-2xl" aria-label={`${t("Voir les détails", "View details")} : ${d.product}`}>{t("Voir les détails", "View details")}</Link>
      </div>
    </li>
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
    [<span key="k">{t("Commission", "Fee")} ({rate} %)<span className="block text-[0.95rem]">{payer}</span></span>, <span key="c" className="amount">{formatXaf(a.commissionXaf, lang)}</span>],
  ];
  if (view !== "SELLER" || a.feePayer !== "SELLER") rows.push([<b key="t" className="text-ink">{t("Total payé par l'acheteur", "Total paid by the buyer")}</b>, <span key="tv" className="amount text-xl text-primary-strong">{formatXaf(a.totalPaidXaf, lang)}</span>]);
  if (view !== "BUYER" && a.sellerNetXaf !== undefined)
    rows.push([<span key="n"><b className="text-ink">{t("Le vendeur reçoit", "The seller receives")}</b>{seller > 0 && <span className="block text-[0.95rem]">{t("après", "after")} {formatXaf(seller, lang)} {t("de commission", "fee")}</span>}</span>, <span key="nv" className="amount text-xl text-safe-ink">{formatXaf(a.sellerNetXaf, lang)}</span>]);
  return <Rows items={rows} />;
}
export const ScoreBadge = ({ score, t }: { score: number; t: T }) => (
  <Link href="/trustscore" className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-safe-soft px-2.5 text-[0.95rem] font-semibold text-safe-ink">{t("TrustScore", "TrustScore")} {score}/100</Link>
);
