import type { Metadata } from "next";
import { connection } from "next/server";
import Image from "next/image";
import Link from "next/link";
import { TrackEvent } from "@/components/analytics/TrackEvent";
import { PoliticaCancelacion } from "@/components/sections/TuEstancia";
import { getCancelacion, getLlegada } from "@/lib/estancia";
import { Suspense } from "react";
import { FormularioReserva } from "@/components/reservar/FormularioReserva";
import { CasaDatos } from "@/components/sections/CasaDatos";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { PageHero } from "@/components/ui/PageHero";
import { Section } from "@/components/ui/Section";
import { getOfertas } from "@/lib/beds24";
import { isBeds24Configured, type CasaSlug } from "@/lib/beds24/client";
import { parseBusqueda, type Busqueda } from "@/lib/busqueda";
import { getCasa, getImagen, type Casa } from "@/lib/content";
import { crearTokenFormulario } from "@/lib/form-token";
import { formatDateLong, formatMXN, plural } from "@/lib/format";
import { localePath, makeT, type Lang, type T } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n-server";
import { pageMeta } from "@/lib/meta";
import { anticipo, formatHora } from "@/lib/reserva";
import { site, whatsappUrl } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const meta = await pageMeta(
    "/reservar/confirmar",
    { title: "Confirmar reserva", description: "Revisa tu estancia en Volcán Laguna y déjanos tu contacto para apartar las fechas." },
    { title: "Confirm your booking", description: "Review your stay at Volcán Laguna and leave your contact details so we can hold the dates." },
  );
  return { ...meta, robots: { index: false, follow: false } };
}

type SearchParams = PageProps<"/[lang]/reservar/confirmar">["searchParams"];

function first(v: string | string[] | undefined): string | null {
  return Array.isArray(v) ? (v[0] ?? null) : (v ?? null);
}

export default async function ConfirmarPage({ searchParams }: PageProps<"/[lang]/reservar/confirmar">) {
  const { t } = await getI18n();
  return (
    <>
      <PageHero
        eyebrow={t("Reservar", "Book")}
        title={t("Confirma tu reserva", "Confirm your booking")}
        lede={t("Revisa tu estancia y déjanos tu contacto. No se cobra nada en línea.", "Review your stay and leave your contact details. Nothing is charged online.")}
      />
      <Section compact>
        <Suspense fallback={<Cargando t={t} />}>
          <Contenido searchParams={searchParams} />
        </Suspense>
      </Section>
    </>
  );
}

function Cargando({ t }: { t: T }) {
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-10" aria-busy="true" aria-label={t("Confirmando disponibilidad", "Confirming availability")}>
      <div className="h-96 animate-pulse rounded-card bg-crema-200/60" />
      <div className="h-96 animate-pulse rounded-card bg-crema-200/60" />
    </div>
  );
}

async function Contenido({ searchParams }: { searchParams: SearchParams }) {
  // Depends on today's date and the query: render at request time.
  await connection();
  const { lang, t } = await getI18n();
  const sp = await searchParams;
  const parsed = parseBusqueda({ arrival: first(sp.arrival), departure: first(sp.departure), personas: first(sp.personas), casa: first(sp.casa) }, lang);
  const b = parsed.busqueda;
  const casa = parsed.casa;
  const ficha = casa ? getCasa(casa, lang) : null;

  if (!b || !casa || !ficha) {
    return <Volver lang={lang} mensaje={parsed.errores[0]?.mensaje ?? t("Elige la casa y las fechas para continuar.", "Choose a house and dates to continue.")} />;
  }
  if (ficha.capacidad < b.personas) {
    return (
      <Volver
        lang={lang}
        mensaje={t(`${ficha.nombre} recibe hasta ${plural(ficha.capacidad, "persona", "personas")}.`, `${ficha.nombre} sleeps up to ${plural(ficha.capacidad, "guest", "guests", lang)}.`)}
        b={b}
        casa={casa}
      />
    );
  }
  const sinDisponibilidad = t("No pudimos consultar la disponibilidad en este momento.", "We couldn't check availability right now.");
  if (!isBeds24Configured()) return <Volver lang={lang} mensaje={sinDisponibilidad} b={b} casa={casa} whatsapp />;

  let total: number | null;
  try {
    const ofertas = await getOfertas(casa, b.arrival, b.departure, b.personas);
    total = ofertas.find((o) => o.unidadesDisponibles > 0)?.total ?? null;
  } catch (e) {
    console.error("[reservar/confirmar]", e instanceof Error ? e.message : e);
    return <Volver lang={lang} mensaje={sinDisponibilidad} b={b} casa={casa} whatsapp />;
  }
  if (total === null) {
    return <Volver lang={lang} mensaje={t(`${ficha.nombre} ya no está disponible en esas fechas.`, `${ficha.nombre} is no longer available on those dates.`)} b={b} casa={casa} whatsapp />;
  }

  const mensajeWhatsApp = t(
    `Hola, quiero reservar ${ficha.nombre} del ${formatDateLong(b.arrival)} al ${formatDateLong(b.departure)} para ${plural(b.personas, "persona", "personas")}. Total ${formatMXN(total)}.`,
    `Hi, I'd like to book ${ficha.nombre} from ${formatDateLong(b.arrival, lang)} to ${formatDateLong(b.departure, lang)} for ${plural(b.personas, "guest", "guests", lang)}. Total ${formatMXN(total)} MXN.`,
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-10">
      <TrackEvent
        name="begin_checkout"
        params={{ casa, value: total, currency: "MXN", arrival: b.arrival, departure: b.departure, noches: b.noches, personas: b.personas, idioma: lang }}
      />
      <Resumen ficha={ficha} b={b} casa={casa} total={total} lang={lang} />
      <div>
        <h2 className="text-h3">{t("Tus datos", "Your details")}</h2>
        <p className="mt-1 text-sm text-ink-500">{t("Solo lo necesario para apartar y escribirte.", "Just what we need to hold your dates and reach you.")}</p>
        <div className="mt-5">
          <FormularioReserva casa={casa} arrival={b.arrival} departure={b.departure} personas={b.personas} total={total} mensajeWhatsApp={mensajeWhatsApp} token={crearTokenFormulario()} />
        </div>
      </div>
    </div>
  );
}

function Resumen({ ficha, b, casa, total, lang }: { ficha: Casa; b: Busqueda; casa: CasaSlug; total: number; lang: Lang }) {
  const t = makeT(lang);
  const img = getImagen(ficha.imagenPrincipal, ficha.nombre, lang);
  const cambiar = localePath(lang, `/reservar?${new URLSearchParams({ casa, arrival: b.arrival, departure: b.departure, personas: String(b.personas) })}`);
  const filas = [
    { label: t("Llegada", "Check-in"), valor: `${formatDateLong(b.arrival, lang)} · ${formatHora(site.checkIn, lang)}` },
    { label: t("Salida", "Check-out"), valor: `${formatDateLong(b.departure, lang)} · ${formatHora(site.checkOut, lang)}` },
    { label: t("Estancia", "Stay"), valor: plural(b.noches, t("noche", "night"), t("noches", "nights"), lang) },
    { label: t("Personas", "Guests"), valor: String(b.personas) },
  ];
  return (
    <aside className="overflow-hidden rounded-card bg-crema-50 shadow-card lg:sticky lg:top-24 lg:self-start">
      <div className="relative aspect-[16/9]">
        <Image src={img.src} alt={img.alt} fill sizes="(min-width: 1024px) 40vw, 100vw" className="object-cover" />
      </div>
      <div className="p-5">
        <h2 className="font-display text-2xl leading-tight text-laguna-900">{ficha.nombre}</h2>
        <CasaDatos capacidad={ficha.capacidad} recamaras={ficha.recamaras} banos={ficha.banos} className="mt-1.5" lang={lang} />
        <dl className="mt-4 divide-y divide-crema-200 text-sm">
          {filas.map((f) => (
            <div key={f.label} className="flex justify-between gap-4 py-2">
              <dt className="text-ink-500">{f.label}</dt>
              <dd className="text-right text-ink-900">{f.valor}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-4 flex items-end justify-between gap-4 border-t border-crema-200 pt-4">
          <p className="text-sm text-ink-500">{t("Total de la estancia", "Total for your stay")}</p>
          <p className="font-display text-3xl leading-none text-laguna-900">
            {formatMXN(total)}
            {lang === "en" ? <span className="ml-1 font-sans text-sm text-ink-500">MXN</span> : null}
          </p>
        </div>
        <p className="mt-2 text-right text-sm text-ink-700">
          {t(`Anticipo para confirmar (50{N}%):`, "Deposit to confirm (50%):")} <span className="font-medium text-ink-900">{formatMXN(anticipo(total))}</span>
        </p>
        <p className="mt-3 text-xs text-ink-500">
          {t("Precio de nuestro sistema de reservas, en pesos mexicanos.", "Price from our booking system, in Mexican pesos (MXN).")}{" "}
          {ficha.slug.endsWith("-para-4")
            ? t(`Hasta 4 personas en ${plural(ficha.recamaras, "recámara", "recámaras")}.`, `Up to 4 guests in ${plural(ficha.recamaras, "bedroom", "bedrooms", lang)}.`)
            : t("Casa completa para tu grupo.", "The whole house for your group.")}
        </p>
        <div className="mt-4 border-t border-crema-200 pt-4">
          <p className="text-sm font-medium text-laguna-900">{getCancelacion(lang).nombre}</p>
          <PoliticaCancelacion className="mt-2" />
          <p className="mt-3 text-xs text-ink-500">{getLlegada(lang).texto}</p>
        </div>
        <Link href={cambiar} className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-laguna-800 underline-offset-2 hover:underline">
          <Icon name="calendario" size={16} /> {t("Cambiar fechas", "Change dates")}
        </Link>
      </div>
    </aside>
  );
}

function Volver({ mensaje, b, casa, whatsapp = false, lang }: { mensaje: string; b?: Busqueda; casa?: CasaSlug; whatsapp?: boolean; lang: Lang }) {
  const t = makeT(lang);
  const q = b ? new URLSearchParams({ ...(casa ? { casa } : {}), arrival: b.arrival, departure: b.departure, personas: String(b.personas) }) : null;
  return (
    <div className="mx-auto max-w-xl rounded-card bg-crema-50 p-5 shadow-card sm:p-6">
      <p className="text-ink-700">{mensaje}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button href={localePath(lang, q ? `/reservar?${q}` : "/reservar")} size="sm">
          <Icon name="calendario" size={18} /> {b ? t("Ver otras fechas", "See other dates") : t("Buscar fechas", "Search dates")}
        </Button>
        {whatsapp ? (
          <Button href={whatsappUrl(t("Hola, quiero reservar en Volcán Laguna.", "Hi, I'd like to book a stay at Volcán Laguna."))} variant="whatsapp" size="sm">
            <Icon name="whatsapp" size={18} /> {t("Reservar por WhatsApp", "Book on WhatsApp")}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
