import { formatDateTime } from "@/lib/format";
import type { Lang, T } from "@/lib/i18n";
import { DISPUTE_STATUS, OUTCOME, pick, REASON } from "@/lib/labels";
import type { getDispute } from "@/server/services/disputes";
import { Photo } from "./deal";
import { Notice, Pill, Rows, Section } from "./ui";

type D = Awaited<ReturnType<typeof getDispute>>;
export function DisputeView({ d, lang, t }: { d: D; lang: Lang; t: T }) {
  const who = { SELLER: `${t("Vendeur", "Seller")}, ${d.transaction.seller}`, BUYER: `${t("Acheteur", "Buyer")}, ${d.transaction.buyer ?? ""}`, ADMIN: t("Équipe TrustDeal", "TrustDeal team") };
  return (
    <>
      <div>
        <Pill tone={d.active ? "red" : "grey"}>{pick(DISPUTE_STATUS[d.status], lang)}</Pill>
        <Rows items={[[t("Référence", "Reference"), d.reference], [t("Motif", "Reason"), pick(REASON[d.reason], lang)], [t("Ouvert par", "Opened by"), who[d.openedBy]], [t("Date", "Date"), formatDateTime(d.createdAt, lang)]]} />
        <p className="mt-2 border-t border-line pt-3 whitespace-pre-line">{d.description}</p>
      </div>
      {d.outcome && <Notice tone="green" title={`${t("Décision :", "Decision:")} ${pick(OUTCOME[d.outcome], lang)}`}>{d.decisionNote}</Notice>}
      <Section title={t("Preuves", "Evidence")}>
        {d.evidence.length ? <ul className="mt-3 grid grid-cols-3 gap-3">{d.evidence.map((e) => <li key={e.id}><a href={`/api/v1/files/${e.fileId}`} target="_blank"><Photo id={e.fileId} alt={`${t("Preuve de", "Evidence from")} ${who[e.by]}`} className="aspect-square w-full rounded-sheet" /></a><p className="mt-1 text-sm text-soft">{e.by === "SELLER" ? t("Vendeur", "Seller") : t("Acheteur", "Buyer")}</p></li>)}</ul> : <p className="mt-1 text-soft">{t("Aucune photo ajoutée.", "No photos added.")}</p>}
      </Section>
      {d.messages.length > 0 && <Section title={t("Échanges", "Messages")}><ul className="mt-1 divide-y divide-line">{d.messages.map((m) => <li key={m.id} className={`py-3 ${m.by === "ADMIN" ? "border-l-2 border-l-ink pl-3" : ""}`}><p className="font-semibold">{who[m.by]}</p><p className="whitespace-pre-line">{m.body}</p><p className="mt-1 text-sm text-soft">{formatDateTime(m.createdAt, lang)}</p></li>)}</ul></Section>}
    </>
  );
}
