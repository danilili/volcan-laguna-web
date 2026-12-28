import { Suspense } from "react";
import { RetirosExplorer, type RetiroItem } from "@/components/retiro/RetirosExplorer";
import { RetirosExplorerConUrl } from "@/components/retiro/RetirosExplorerConUrl";
import { CierreRetiros } from "@/components/retiro/CierreRetiros";
import { Button } from "@/components/ui/Button";
import { PageHero } from "@/components/ui/PageHero";
import { Section, SectionHeading } from "@/components/ui/Section";
import { getImagen, getRetirosPasados, getRetirosProximos, type Retiro } from "@/lib/content";
import { formatDateRange } from "@/lib/format";
import { localePath, type Lang } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n-server";
import { pageMeta, retiroPreview } from "@/lib/meta";
import { categoriaLabel, normalizar } from "@/lib/retiro-categorias";

export async function generateMetadata() {
  const { t } = await getI18n();
  const meta = await pageMeta(
    "/retiros",
    { title: "Retiros", description: "Retiros de yoga, bienestar y comunidad a la orilla de la laguna. Próximas fechas y retiros pasados." },
    { title: "Retreats", description: "Yoga, wellness and community retreats on the shore of the lake. Upcoming dates and past retreats." },
  );
  return { ...meta, ...(await retiroPreview("retiros", t("Ceremonia al atardecer en el muelle de Volcán Laguna", "Sunset ceremony on the dock at Volcán Laguna"))) };
}

/** Plain text of a retreat for the search box (markdown and links stripped). */
function textoBuscable(r: Retiro): string {
  const cuerpo = r.contenido.replace(/!\[[^\]]*\]\([^)]*\)/g, " ").replace(/\]\([^)]*\)/g, " ").replace(/[#*_>|`[\]-]/g, " ");
  const tipos = (r.categorias ?? []).flatMap((c) => [categoriaLabel(c, "es"), categoriaLabel(c, "en")]);
  return normalizar([r.titulo, r.resumen, cuerpo, ...tipos].join(" "));
}

function toItem(r: Retiro, lang: Lang): RetiroItem {
  const foto = getImagen(r.imagenes[0]?.src ?? "/images/general/retiros-03-jardin-arboles.jpg", r.titulo, lang);
  return {
    slug: r.slug,
    href: localePath(lang, `/retiros/${r.slug}`),
    titulo: r.titulo,
    resumen: r.resumen,
    fecha: r.fechaInicio ? formatDateRange(r.fechaInicio, r.fechaFin, lang) : null,
    proximo: r.estado === "proximo",
    foto: { src: foto.src, alt: foto.alt },
    categorias: r.categorias ?? [],
    busqueda: textoBuscable(r),
  };
}

export default async function RetirosPage() {
  const { lang, t, href } = await getI18n();
  const proximos = getRetirosProximos(lang);
  const pasados = getRetirosPasados(lang);
  const items = [...proximos, ...pasados].map((r) => toItem(r, lang));
  const hero = getImagen(
    "/images/general/retiros-05-muelle-ceremonia-atardecer.jpg",
    t("Ceremonia al atardecer en el muelle de Volcán Laguna", "Sunset ceremony on the dock at Volcán Laguna"),
    lang,
  );

  return (
    <>
      <PageHero
        eyebrow={t("Retiros", "Retreats")}
        title={t("Un lugar para volver a ti", "A place to come back to yourself")}
        lede={t(
          "Ofrecemos hospedaje, gastronomía y toda la logística para que maestros y facilitadores creen experiencias transformadoras en un santuario de conexión con la naturaleza.",
          "We provide lodging, food and all the logistics so teachers and facilitators can create transformative experiences in a sanctuary for reconnecting with nature.",
        )}
        image={hero}
        size="tall"
      >
        <div className="flex flex-wrap gap-3">
          <Button href={`${href("/organiza-tu-retiro")}#cotizar`} size="lg">
            {t("Cotiza tu retiro", "Get a quote")}
          </Button>
          <Button href={href("/organiza-tu-retiro")} variant="inverse" size="lg">
            {t("Cómo funciona", "How it works")}
          </Button>
        </div>
      </PageHero>

      <Section compact>
        <SectionHeading
          eyebrow={t("Retiros en Volcán Laguna", "Retreats at Volcán Laguna")}
          title={t("Encuentra tu retiro", "Find your retreat")}
        />
        <div className="mt-6">
          {/* Static HTML has the full list; the URL filters (?tipo=…) apply in the browser. */}
          <Suspense fallback={<RetirosExplorer items={items} />}>
            <RetirosExplorerConUrl items={items} />
          </Suspense>
        </div>
        {proximos.length ? null : (
          <p className="mt-8 text-ink-700">
            {t(
              "Pronto anunciaremos nuevas fechas. Mientras tanto, si organizas retiros, la laguna está lista para el tuyo.",
              "New dates coming soon. In the meantime, if you lead retreats, the lake is ready for yours.",
            )}
          </p>
        )}
      </Section>
      <Section compact tone="blanco">
        <CierreRetiros origen="retiros" />
      </Section>
    </>
  );
}
