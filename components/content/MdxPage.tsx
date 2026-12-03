import type { ReactNode } from "react";
import { Mdx } from "@/components/content/Mdx";
import { PageHero } from "@/components/ui/PageHero";
import { Section } from "@/components/ui/Section";
import { Todo } from "@/components/ui/Todo";
import { getImagen, getPagina } from "@/lib/content";
import { formatDateLong } from "@/lib/format";
import { getI18n } from "@/lib/i18n-server";

type Props = {
  slug: string;
  fallbackTitle: string;
  eyebrow?: string;
  lede?: string;
  image?: string;
  size?: "tall" | "short";
  heroChildren?: ReactNode;
  before?: ReactNode;
  after?: ReactNode;
};

/** Hero + MDX body for a content page; shows a TODO when the MDX isn't exported yet. */
export async function MdxPage({ slug, fallbackTitle, eyebrow, lede, image, size, heroChildren, before, after }: Props) {
  const { lang, t } = await getI18n();
  const page = getPagina(slug, lang);
  const hero = image ? getImagen(image, page?.titulo ?? fallbackTitle, lang) : undefined;
  return (
    <>
      <PageHero eyebrow={eyebrow} title={page?.titulo ?? fallbackTitle} lede={lede ?? page?.resumen} image={hero} size={size}>
        {heroChildren}
      </PageHero>
      {before}
      <Section compact containerSize="narrow">
        {page ? <Mdx source={page.body} /> : <Todo>Falta exportar content/{slug}.mdx desde el staging (scripts/export-wordpress.ts).</Todo>}
        {page?.actualizado ? <p className="mt-8 text-xs text-ink-500">{t("Última actualización", "Last updated")}: {formatActualizado(page.actualizado, lang)}</p> : null}
      </Section>
      {after}
    </>
  );
}

/** "2026-12-03" → "3 de diciembre de 2026" / "December 3, 2026"; anything else as is. */
function formatActualizado(v: string | Date, lang: "es" | "en") {
  const iso = v instanceof Date ? v.toISOString().slice(0, 10) : String(v);
  return /^\d{4}-\d{2}-\d{2}$/.test(iso) ? formatDateLong(iso, lang) : iso;
}
