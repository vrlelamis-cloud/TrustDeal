import { i18n } from "@/server/page";
export async function DemoBanner() {
  const { t } = await i18n();
  return (
    <p className="bg-[#fdf0d8] px-4 py-1.5 text-center text-[0.95rem] text-[#6b3a02]">
      <b>{t("Mode démo", "Demo mode")}</b> : {t("aucun argent réel n'est utilisé.", "no real money is used.")}
    </p>
  );
}
