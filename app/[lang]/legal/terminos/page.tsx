import { MdxPage } from "@/components/content/MdxPage";
import { getI18n } from "@/lib/i18n-server";
import { pageMeta } from "@/lib/meta";

export async function generateMetadata() {
  return pageMeta("/legal/terminos", { title: "Términos y condiciones" }, { title: "Terms and conditions" });
}

export default async function TerminosPage() {
  const { t } = await getI18n();
  return <MdxPage slug="legal/terminos" fallbackTitle={t("Términos y condiciones", "Terms and conditions")} eyebrow="Legal" />;
}
