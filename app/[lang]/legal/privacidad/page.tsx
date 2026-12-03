import { MdxPage } from "@/components/content/MdxPage";
import { getI18n } from "@/lib/i18n-server";
import { pageMeta } from "@/lib/meta";

export async function generateMetadata() {
  return pageMeta("/legal/privacidad", { title: "Aviso de privacidad" }, { title: "Privacy notice" });
}

export default async function PrivacidadPage() {
  const { t } = await getI18n();
  return <MdxPage slug="legal/privacidad" fallbackTitle={t("Aviso de privacidad", "Privacy notice")} eyebrow="Legal" />;
}
