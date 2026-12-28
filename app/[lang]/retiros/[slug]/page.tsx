import { TrackEvent } from "@/components/analytics/TrackEvent";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Mdx } from "@/components/content/Mdx";
import { CierreRetiros } from "@/components/retiro/CierreRetiros";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { PageHero } from "@/components/ui/PageHero";
import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";
import { YouTubeVideo } from "@/components/ui/YouTubeVideo";
import { getImagen, getRetiro, getRetiros } from "@/lib/content";
import { formatDateRange } from "@/lib/format";
import { getI18n } from "@/lib/i18n-server";
import { pageMeta, retiroPreview } from "@/lib/meta";
import { whatsappUrl } from "@/lib/site";

export function generateStaticParams() {
  return getRetiros().map((r) => ({ slug: r.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/retiros/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const es = getRetiro(slug, "es");
  const en = getRetiro(slug, "en");
  if (!es || !en) return {};
  const { lang } = await getI18n();
  return {
    ...(await pageMeta(`/retiros/${slug}`, { title: es.titulo, description: es.resumen }, { title: en.titulo, description: en.resumen })),
    ...(await retiroPreview(slug, (lang === "en" ? en : es).titulo)),
  };
}

export default async function RetiroPage({ params }: PageProps<"/[lang]/retiros/[slug]">) {
  const { slug } = await params;
  const { lang, t, href } = await getI18n();
  const r = getRetiro(slug, lang);
  if (!r) notFound();
  const hero = getImagen(r.fotoEncabezado ?? r.imagenes[0]?.src ?? "/images/general/retiros-02-salon-chimenea.jpg", r.titulo, lang);
  const resto = r.imagenes.slice(1, 13);

  return (
    <>
      <TrackEvent name="view_retreat" params={{ retiro: r.slug, idioma: lang }} />
      <PageHero
        eyebrow={r.estado === "proximo" ? t("Próximo retiro", "Upcoming retreat") : t("Retiro pasado", "Past retreat")}
        title={r.titulo}
        lede={r.fechaInicio ? formatDateRange(r.fechaInicio, r.fechaFin, lang) : undefined}
        image={hero}
      >
        {r.estado === "proximo" ? (
          <Button href={whatsappUrl(t(`Hola, me interesa el retiro "${r.titulo}".`, `Hi, I'm interested in the retreat "${r.titulo}".`))} variant="whatsapp" size="lg">
            <Icon name="whatsapp" size={20} /> {t("Quiero más información", "I'd like more info")}
          </Button>
        ) : null}
      </PageHero>
      <Section compact containerSize="narrow">
        <Mdx source={r.contenido} />
        {r.youtube ? (
          <div className="mt-10">
            <YouTubeVideo
              id={r.youtube}
              titulo={t(`Así se vivió ${r.titulo}`, `${r.titulo}: how it felt`)}
              etiqueta={t("Video · con sonido", "Video · with sound")}
            />
          </div>
        ) : null}
        {resto.length ? (
          <ul className="mt-10 grid grid-cols-2 gap-2 sm:gap-3">
            {resto.map((g, i) => (
              <Reveal as="li" key={g.src} delay={(i % 2) * 0.05} className={i % 3 === 0 ? "col-span-2" : ""}>
                <div className={`relative overflow-hidden rounded-card ${i % 3 === 0 ? "aspect-[16/10]" : "aspect-[4/3]"}`}>
                  <Image src={g.src} alt={g.alt || getImagen(g.src, "", lang).alt} fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
                </div>
              </Reveal>
            ))}
          </ul>
        ) : null}
        <div className="mt-10">
          <Button href={href("/retiros")} variant="secondary">
            {t("Todos los retiros", "All retreats")}
          </Button>
        </div>
      </Section>
      <Section compact tone="blanco">
        <CierreRetiros origen={r.slug} />
      </Section>
    </>
  );
}
