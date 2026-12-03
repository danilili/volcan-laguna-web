import { Button } from "@/components/ui/Button";
import { PageHero } from "@/components/ui/PageHero";
import { Section } from "@/components/ui/Section";
import { getI18n } from "@/lib/i18n-server";

export default async function NotFound() {
  const { t, href } = await getI18n();
  return (
    <>
      <PageHero
        eyebrow="404"
        title={t("Esta orilla no existe", "This shore doesn't exist")}
        lede={t("La página que buscas no está aquí, pero la laguna sí.", "The page you're looking for isn't here, but the lake is.")}
      />
      <Section compact>
        <Button href={href("/")}>{t("Volver al inicio", "Back to home")}</Button>
      </Section>
    </>
  );
}
