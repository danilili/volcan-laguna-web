import { TrackEvent } from "@/components/analytics/TrackEvent";
import { connection } from "next/server";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { Calendario, diasDelMes, type Seleccion } from "@/components/reservar/Calendario";
import { ResultadoCasa } from "@/components/reservar/ResultadoCasa";
import { CasaDatos } from "@/components/sections/CasaDatos";
import { DateBar } from "@/components/sections/DateBar";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { PageHero } from "@/components/ui/PageHero";
import { Section } from "@/components/ui/Section";
import { getCalendario } from "@/lib/beds24";
import { addDays, dayOfWeek, daysBetween, hoyISO, isBeds24Configured, type CasaSlug } from "@/lib/beds24/client";
import { buscarCasas, MAX_DIAS_ADELANTE, parseBusqueda, type BusquedaParse, type Resultado } from "@/lib/busqueda";
import { getCasa, getCasas, getImagen } from "@/lib/content";
import { formatDateRange, plural } from "@/lib/format";
import { localePath, makeT, type Lang, type T } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n-server";
import { pageMeta } from "@/lib/meta";
import { whatsappUrl } from "@/lib/site";

export async function generateMetadata() {
  return pageMeta(
    "/reservar",
    { title: "Reservar", description: "Elige tus fechas y consulta la disponibilidad y el precio de las casas de Volcán Laguna en tiempo real." },
    { title: "Book your stay", description: "Pick your dates and check real-time availability and prices for the Volcán Laguna houses." },
  );
}

type SearchParams = PageProps<"/[lang]/reservar">["searchParams"];

function first(v: string | string[] | undefined): string | null {
  return Array.isArray(v) ? (v[0] ?? null) : (v ?? null);
}

async function leer(searchParams: SearchParams, lang: Lang): Promise<BusquedaParse & { mes: string | null }> {
  // Everything below depends on today's date and the query: render at request time.
  await connection();
  const sp = await searchParams;
  const parsed = parseBusqueda({ arrival: first(sp.arrival), departure: first(sp.departure), personas: first(sp.personas), casa: first(sp.casa) }, lang);
  const mes = first(sp.mes);
  return { ...parsed, mes: mes && /^\d{4}-\d{2}$/.test(mes) ? mes : null };
}

/* ------------------------------------------------------------------ page */

export default async function ReservarPage({ searchParams }: PageProps<"/[lang]/reservar">) {
  const { lang, t } = await getI18n();
  const hero = getImagen("/images/santuario/santuario-02-muelle-privado-lago.jpg", t("Muelle privado al lago", "Private dock on the lake"), lang);
  return (
    <>
      <PageHero
        eyebrow={t("Reservar", "Book")}
        title={t("Elige tus fechas", "Pick your dates")}
        lede={t("Disponibilidad y precio en tiempo real, directo de nuestro sistema de reservas.", "Real-time availability and prices, straight from our booking system.")}
        image={hero}
        size="low"
      >
        <Suspense fallback={null}>
          <CasaElegida searchParams={searchParams} />
        </Suspense>
      </PageHero>
      <Section compact className="max-sm:pt-4">
        <Suspense fallback={<DateBar accion={t("Buscar", "Search")} />}>
          <Buscador searchParams={searchParams} />
        </Suspense>
        <Suspense fallback={<Cargando t={t} />}>
          <Resultados searchParams={searchParams} />
        </Suspense>
      </Section>
    </>
  );
}

async function CasaElegida({ searchParams }: { searchParams: SearchParams }) {
  const { lang } = await getI18n();
  const { casa } = await leer(searchParams, lang);
  const c = casa ? getCasa(casa, lang) : null;
  if (!c) return null;
  return (
    <p className="inline-flex items-center gap-2 rounded-pill bg-crema-50/12 px-3 py-1.5 text-sm">
      <Icon name="check" size={16} className="text-arena-500" /> {c.nombre}
    </p>
  );
}

async function Buscador({ searchParams }: { searchParams: SearchParams }) {
  const { lang, t } = await getI18n();
  const { arrival, departure, personas, casa } = await leer(searchParams, lang);
  return <DateBar key={`${arrival}|${departure}|${personas}|${casa}`} accion={t("Buscar", "Search")} defaults={{ arrival, departure, personas, casa }} />;
}

function Cargando({ t }: { t: T }) {
  return (
    <div className="mt-8 space-y-4" aria-busy="true" aria-label={t("Consultando disponibilidad", "Checking availability")}>
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-40 animate-pulse rounded-card bg-crema-200/60" />
      ))}
    </div>
  );
}

/* --------------------------------------------------------------- results */

async function Resultados({ searchParams }: { searchParams: SearchParams }) {
  const { lang, t, href } = await getI18n();
  const q = await leer(searchParams, lang);
  const hoy = hoyISO();

  if (q.errores.length) {
    return (
      <div className="mt-6 rounded-card border border-arena-300 bg-arena-100 p-4 text-sm text-arena-700">
        <ul className="list-disc space-y-1 pl-5">
          {q.errores.map((e) => (
            <li key={e.campo + e.mensaje}>{e.mensaje}</li>
          ))}
        </ul>
      </div>
    );
  }

  if (!isBeds24Configured()) return <SinBeds24 t={t} />;

  // No dates yet: pick a house, then its calendar.
  if (!q.busqueda) {
    return (
      <>
        {q.casa ? (
          <div className="mt-8">
            <CalendarioCasa casa={q.casa} seleccion={{ arrival: q.arrival, departure: null }} personas={q.personas} mes={q.mes} hoy={hoy} />
          </div>
        ) : null}
        <OpcionesCasa actual={q.casa} personas={q.personas} lang={lang} />
      </>
    );
  }

  const b = q.busqueda;
  let resultados: Resultado[];
  try {
    resultados = await buscarCasas(b, lang);
  } catch (e) {
    console.error("[reservar]", e);
    return <SinBeds24 t={t} />;
  }
  const disponibles = resultados.filter((r) => r.estado === "disponible");
  const resto = resultados.filter((r) => r.estado !== "disponible");
  // Free houses that only ask for more nights (high season): say so and offer
  // the shortest stay that works instead of a flat "nothing free".
  const minimoNoches = Math.min(...resto.filter((r) => r.estado === "minimo" && r.minimoLibre).map((r) => r.minStay!));
  const sugerencia = disponibles.length === 0 && Number.isFinite(minimoNoches) ? minimoNoches : null;
  const salidaSugerida = sugerencia ? addDays(b.arrival, sugerencia) : null;
  const urlSugerida = salidaSugerida
    ? href(`/reservar?${new URLSearchParams({ ...(b.casa ? { casa: b.casa } : {}), arrival: b.arrival, departure: salidaSugerida, personas: String(b.personas) })}`)
    : null;

  return (
    <>
      <TrackEvent
        name="search_availability"
        params={{ arrival: b.arrival, departure: b.departure, noches: b.noches, personas: b.personas, casa: b.casa ?? "todas", disponibles: disponibles.length, idioma: lang }}
      />
      <div className="mt-5 sm:mt-8">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-arena-600">
            {formatDateRange(b.arrival, b.departure, lang)} · {plural(b.noches, t("noche", "night"), t("noches", "nights"), lang)} ·{" "}
            {plural(b.personas, t("persona", "guest"), t("personas", "guests"), lang)}
          </p>
          <h2 className="mt-1 text-h3">
            {disponibles.length === 0
              ? sugerencia
                ? t(`En esas fechas la estancia mínima es de ${plural(sugerencia, "noche", "noches")}`, `Those dates have a ${plural(sugerencia, "night", "nights", lang)} minimum stay`)
                : t("No hay casas libres en esas fechas", "No houses are free on those dates")
              : disponibles.length === 1
                ? t("Una casa disponible", "One house available")
                : t(`${disponibles.length} casas disponibles`, `${disponibles.length} houses available`)}
          </h2>
        </div>
      </div>

      {disponibles.length ? (
        <>
          <ul className="mt-3 space-y-4 sm:mt-5">
            {disponibles.map((r) => (
              <li key={r.slug}>
                <ResultadoCasa r={r} busqueda={b} destacada={r.slug === b.casa} lang={lang} />
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-ink-500">{t("Precios totales de nuestro sistema de reservas, en pesos mexicanos.", "Total prices from our booking system, in Mexican pesos (MXN).")}</p>
        </>
      ) : sugerencia && urlSugerida && salidaSugerida ? (
        <div className="mt-5 rounded-card bg-crema-50 p-5 shadow-card">
          <p className="text-ink-700">
            {t(
              `Hay casas libres desde el día que llegas, pero en esa temporada se rentan por ${plural(sugerencia, "noche", "noches")} como mínimo.`,
              `There are houses free from your check-in day, but in that season they rent for at least ${plural(sugerencia, "night", "nights", lang)}.`,
            )}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button href={urlSugerida} prefetch={false} size="sm">
              {t("Buscar", "Search")} {formatDateRange(b.arrival, salidaSugerida, lang)} <Icon name="flecha" size={18} />
            </Button>
            <Button
              href={whatsappUrl(
                t(
                  `Hola, busco casa ${formatDateRange(b.arrival, b.departure)} para ${plural(b.personas, "persona", "personas")}. ¿Hay forma de quedarnos ${plural(b.noches, "noche", "noches")}?`,
                  `Hi, I'm looking for a house ${formatDateRange(b.arrival, b.departure, lang)} for ${plural(b.personas, "guest", "guests", lang)}. Is there any way we could stay ${plural(b.noches, "night", "nights", lang)}?`,
                ),
              )}
              variant="whatsapp"
              size="sm"
            >
              <Icon name="whatsapp" size={18} /> {t("Preguntar por WhatsApp", "Ask on WhatsApp")}
            </Button>
          </div>
        </div>
      ) : (
        <div className="mt-5 rounded-card bg-crema-50 p-5 shadow-card">
          <p className="text-ink-700">
            {t(
              "Prueba otras fechas en el calendario o escríbenos: a veces podemos acomodar llegadas y salidas.",
              "Try other dates on the calendar or message us: sometimes we can work around check-in and check-out days.",
            )}
          </p>
          <Button
            href={whatsappUrl(
              t(
                `Hola, busco casa ${formatDateRange(b.arrival, b.departure)} para ${plural(b.personas, "persona", "personas")}. ¿Qué opciones hay?`,
                `Hi, I'm looking for a house ${formatDateRange(b.arrival, b.departure, lang)} for ${plural(b.personas, "guest", "guests", lang)}. What options are there?`,
              ),
            )}
            variant="whatsapp"
            size="sm"
            className="mt-4"
          >
            <Icon name="whatsapp" size={18} /> {t("Preguntar por WhatsApp", "Ask on WhatsApp")}
          </Button>
        </div>
      )}

      {b.casa ? (
        <div className="mt-10">
          <CalendarioCasa casa={b.casa} seleccion={{ arrival: b.arrival, departure: b.departure }} personas={b.personas} mes={q.mes} hoy={hoy} />
        </div>
      ) : null}

      {resto.length ? (
        <>
          <h2 className="mt-10 text-h3">{t("Las demás casas en esas fechas", "The other houses on those dates")}</h2>
          <ul className="mt-4 space-y-4">
            {resto.map((r) => (
              <li key={r.slug}>
                <ResultadoCasa r={r} busqueda={b} destacada={r.slug === b.casa} lang={lang} />
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </>
  );
}

function SinBeds24({ t }: { t: T }) {
  return (
    <div className="mt-8 rounded-card bg-crema-50 p-5 shadow-card">
      <p className="text-ink-700">
        {t(
          "No pudimos consultar la disponibilidad en este momento. Escríbenos y te confirmamos fechas y precio al instante.",
          "We couldn't check availability right now. Message us and we'll confirm dates and prices right away.",
        )}
      </p>
      <Button href={whatsappUrl(t("Hola, quiero reservar en Volcán Laguna.", "Hi, I'd like to book a stay at Volcán Laguna."))} variant="whatsapp" size="sm" className="mt-4">
        <Icon name="whatsapp" size={18} /> {t("Reservar por WhatsApp", "Book on WhatsApp")}
      </Button>
    </div>
  );
}

/* -------------------------------------------------------------- calendar */

const MESES_VISIBLES = 2;

function mesDe(iso: string): string {
  return iso.slice(0, 7);
}

function sumarMeses(ym: string, n: number): string {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

async function CalendarioCasa({ casa, seleccion, personas, mes, hoy }: { casa: CasaSlug; seleccion: Seleccion; personas: number; mes: string | null; hoy: string }) {
  const { lang, t, href: localHref } = await getI18n();
  const ficha = getCasa(casa, lang);
  if (!ficha) return null;

  const mesActual = mesDe(hoy);
  let inicio = mes ?? (seleccion.arrival ? mesDe(seleccion.arrival) : mesActual);
  if (inicio < mesActual) inicio = mesActual;
  // Never walk the calendar past the booking horizon (crawlers follow "next month" forever).
  const mesTope = mesDe(addDays(hoy, MAX_DIAS_ADELANTE));
  if (inicio > sumarMeses(mesTope, 1 - MESES_VISIBLES)) inicio = sumarMeses(mesTope, 1 - MESES_VISIBLES);
  const meses = Array.from({ length: MESES_VISIBLES }, (_, i) => sumarMeses(inicio, i));
  const desde = diasDelMes(meses[0])[0] < hoy ? hoy : diasDelMes(meses[0])[0];
  const hasta = diasDelMes(meses[meses.length - 1]).at(-1)!;

  let noches: Awaited<ReturnType<typeof getCalendario>> = [];
  try {
    noches = daysBetween(desde, hasta) >= 0 ? await getCalendario(casa, desde, hasta) : [];
    // "Para 4": weekends Bea has not opened yet carry a 7-night minimum
    // (VL · pareja-rule). Show them as taken, not as free with a note.
    if (casa.endsWith("-para-4")) {
      noches = noches.map((n) => (n.disponible && (n.minStay ?? 0) >= 7 && [5, 6].includes(dayOfWeek(n.fecha)) ? { ...n, disponible: false } : n));
    }
  } catch (e) {
    console.error("[reservar] calendario", e);
    return <SinBeds24 t={t} />;
  }

  const href = (s: Seleccion, m?: string) => {
    const q = new URLSearchParams({ casa, personas: String(personas) });
    if (s.arrival) q.set("arrival", s.arrival);
    if (s.departure) q.set("departure", s.departure);
    if (m) q.set("mes", m);
    return localHref(`/reservar?${q}#calendario`);
  };

  return (
    <div id="calendario" className="scroll-mt-24">
      <TrackEvent name="view_calendar" params={{ casa, idioma: lang }} />
      <Calendario
        nombre={ficha.nombre}
        noches={noches}
        meses={meses}
        hoy={hoy}
        seleccion={seleccion}
        hrefFor={(s) => href(s, s.arrival ? undefined : inicio)}
        mesAnterior={inicio > mesActual ? href(seleccion, sumarMeses(inicio, -1)) : null}
        mesSiguiente={meses[meses.length - 1] < mesTope ? href(seleccion, sumarMeses(inicio, 1)) : null}
        lang={lang}
      />
    </div>
  );
}

/* --------------------------------------------------------- house picker */

function OpcionesCasa({ actual, personas, lang }: { actual: CasaSlug | null; personas: number; lang: Lang }) {
  const t = makeT(lang);
  const casas = getCasas(lang).filter((c) => c.slug !== actual);
  return (
    <div className="mt-10">
      <h2 className="text-h3">{actual ? t("¿Otra casa?", "Another house?") : t("¿Qué casa te interesa?", "Which house are you interested in?")}</h2>
      <p className="mt-1 text-sm text-ink-500">
        {t("Elige una para ver su calendario, o busca directamente con tus fechas arriba.", "Pick one to see its calendar, or search with your dates above.")}
      </p>
      <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {casas.map((c) => {
          const img = getImagen(c.imagenPrincipal, c.nombre, lang);
          return (
            <li key={c.slug}>
              <Link
                href={localePath(lang, `/reservar?casa=${c.slug}&personas=${personas}#calendario`)}
                scroll={false}
                prefetch={false}
                className="group flex items-center gap-3 rounded-card bg-crema-50 p-2.5 pr-4 shadow-card transition-transform duration-200 hover:-translate-y-0.5"
              >
                <span className="relative block h-16 w-20 shrink-0 overflow-hidden rounded-lg">
                  <Image src={img.src} alt="" fill sizes="80px" className="object-cover" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-lg leading-tight text-laguna-900">{c.nombre}</span>
                  <CasaDatos capacidad={c.capacidad} recamaras={c.recamaras} size={16} className="mt-1 text-xs" lang={lang} />
                </span>
                <Icon name="chevron" size={18} className="-rotate-90 text-ink-300 transition-colors group-hover:text-laguna-800" />
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
