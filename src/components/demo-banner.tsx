import { i18n } from "@/server/page";
export async function DemoBanner() {
  const { t } = await i18n();
  return (
    <aside aria-label={t("Mode démo", "Demo mode")}><p className="bg-wait-soft px-4 py-1.5 text-center text-[0.9rem] text-wait-ink">
      <b>{t("Mode démo", "Demo mode")}</b> : {t("aucun argent réel n'est utilisé.", "no real money is used.")}
    </p></aside>
  );
}
