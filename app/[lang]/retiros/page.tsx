import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { PageHero } from "@/components/ui/PageHero";
import { Reveal } from "@/components/ui/Reveal";
import { Section, SectionHeading } from "@/components/ui/Section";
import { Todo } from "@/components/ui/Todo";
import { getImagen, getRetirosPasados, getRetirosProximos, type Retiro } from "@/lib/content";
import { formatDateRange } from "@/lib/format";
import { localePath, type Lang } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n-server";
import { pageMeta } from "@/lib/meta";

export async function generateMetadata() {
  return pageMeta(
    "/retiros",
    { title: "Retiros", description: "Retiros de yoga, bienestar y comunidad a la orilla de la laguna. Próximas fechas y retiros pasados." },
    { title: "Retreats", description: "Yoga, wellness and community retreats on the shore of the lake. Upcoming dates and past retreats." },
  );
}

function RetiroCard({ r, i, lang }: { r: Retiro; i: number; lang: Lang }) {
  const foto = getImagen(r.imagenes[0]?.src ?? "/images/general/retiros-03-jardin-arboles.jpg", r.titulo, lang);
  return (
    <Reveal as="li" delay={(i % 3) * 0.06}>
      <Link href={localePath(lang, `/retiros/${r.slug}`)} className="group flex h-full flex-col overflow-hidden rounded-card bg-crema-50 shadow-card transition-transform duration-200 hover:-translate-y-0.5">
        <span className="relative block aspect-[4/3] overflow-hidden">
          <Image src={foto.src} alt={foto.alt} fill sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
        </span>
        <span className="flex flex-1 flex-col p-4 sm:p-5">
          {r.fechaInicio ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.14em] text-arena-600">
              <Icon name="calendario" size={14} /> {formatDateRange(r.fechaInicio, r.fechaFin, lang)}
            </span>
          ) : null}
          <span className="mt-1 font-display text-xl leading-tight text-laguna-900">{r.titulo}</span>
          <span className="mt-2 line-clamp-2 text-sm text-ink-500">{r.resumen}</span>
        </span>
      </Link>
    </Reveal>
  );
}

export default async function RetirosPage() {
  const { lang, t, href } = await getI18n();
  const proximos = getRetirosProximos(lang);
  const pasados = getRetirosPasados(lang);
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
          eyebrow={t("Próximas fechas", "Upcoming dates")}
          title={proximos.length ? t("Próximos retiros", "Upcoming retreats") : t("Pronto anunciaremos nuevas fechas", "New dates coming soon")}
        />
        {proximos.length ? (
          <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {proximos.map((r, i) => (
              <RetiroCard key={r.slug} r={r} i={i} lang={lang} />
            ))}
          </ul>
        ) : (
          <div className="mt-6 space-y-3">
            <p className="text-ink-700">
              {t("Mientras tanto, si organizas retiros, la laguna está lista para el tuyo.", "In the meantime, if you lead retreats, the lake is ready for yours.")}
            </p>
            <Todo>Los retiros se migrarán a Supabase en la semana 3; por ahora salen de content/retiros.json.</Todo>
          </div>
        )}
      </Section>

      {pasados.length ? (
        <Section tone="blanco" compact>
          <SectionHeading eyebrow={t("Memoria", "Looking back")} title={t("Retiros que ya pasaron por aquí", "Retreats we've hosted")} />
          <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {pasados.map((r, i) => (
              <RetiroCard key={r.slug} r={r} i={i} lang={lang} />
            ))}
          </ul>
        </Section>
      ) : null}
    </>
  );
}
