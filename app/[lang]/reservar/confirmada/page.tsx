import { TrackEvent } from "@/components/analytics/TrackEvent";
import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { PageHero } from "@/components/ui/PageHero";
import { Section } from "@/components/ui/Section";
import { isCasaSlug, isIsoDate } from "@/lib/beds24/client";
import { getCasa } from "@/lib/content";
import { formatDateLong, formatMXN, plural } from "@/lib/format";
import { getI18n } from "@/lib/i18n-server";
import { pageMeta } from "@/lib/meta";
import { anticipo, formatHora } from "@/lib/reserva";
import { site, whatsappUrl } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const meta = await pageMeta(
    "/reservar/confirmada",
    { title: "Solicitud recibida", description: "Tu solicitud de reserva en Volcán Laguna quedó registrada." },
    { title: "Request received", description: "Your booking request at Volcán Laguna has been received." },
  );
  return { ...meta, robots: { index: false, follow: false } };
}

type SearchParams = PageProps<"/[lang]/reservar/confirmada">["searchParams"];

function first(v: string | string[] | undefined): string | null {
  return Array.isArray(v) ? (v[0] ?? null) : (v ?? null);
}

export default async function ConfirmadaPage({ searchParams }: PageProps<"/[lang]/reservar/confirmada">) {
  const { t } = await getI18n();
  return (
    <>
      <PageHero
        eyebrow={t("Reservar", "Book")}
        title={t("¡Recibimos tu solicitud!", "We got your request!")}
        lede={t("Tus fechas ya quedaron apartadas. Te escribimos por WhatsApp para confirmar.", "Your dates are on hold. We'll message you on WhatsApp to confirm.")}
      />
      <Section compact>
        <Suspense fallback={<div className="mx-auto h-80 max-w-2xl animate-pulse rounded-card bg-crema-200/60" />}>
          <Detalle searchParams={searchParams} />
        </Suspense>
      </Section>
    </>
  );
}

async function Detalle({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  const { lang, t, href } = await getI18n();
  const sp = await searchParams;
  const folio = (first(sp.folio) ?? "").replace(/[^0-9a-z-]/gi, "").slice(0, 12);
  const casa = first(sp.casa);
  const ficha = isCasaSlug(casa) ? getCasa(casa, lang) : null;
  const arrival = first(sp.arrival);
  const departure = first(sp.departure);
  const personas = Number(first(sp.personas));
  const total = Number(first(sp.total));

  if (!folio) {
    return (
      <div className="mx-auto max-w-xl rounded-card bg-crema-50 p-5 shadow-card sm:p-6">
        <p className="text-ink-700">{t("Para reservar, empieza eligiendo tus fechas.", "To book, start by picking your dates.")}</p>
        <Button href={href("/reservar")} size="sm" className="mt-4">
          <Icon name="calendario" size={18} /> {t("Buscar fechas", "Search dates")}
        </Button>
      </div>
    );
  }

  const estancia = ficha && isIsoDate(arrival) && isIsoDate(departure);
  const texto = t(
    `Hola, acabo de enviar una solicitud de reserva en el sitio (folio ${folio})${ficha ? ` para ${ficha.nombre}` : ""}.`,
    `Hi, I just sent a booking request on the website (reference ${folio})${ficha ? ` for ${ficha.nombre}` : ""}.`,
  );
  const pasos = [
    t(
      `Beatriz te escribe por WhatsApp al número que nos diste para el anticipo del 50 %${total > 0 ? ` (${formatMXN(anticipo(total))})` : ""}.`,
      `Beatriz will message you on WhatsApp at the number you gave us about the 50% deposit${total > 0 ? ` (${formatMXN(anticipo(total))} MXN)` : ""}.`,
    ),
    t(
      "Con el anticipo tu reserva queda confirmada y te mandamos las indicaciones para llegar.",
      "Once the deposit is paid, your booking is confirmed and we'll send you directions to get here.",
    ),
    t(
      `Entrada a partir de las ${site.checkIn} y salida a las ${site.checkOut}.`,
      `Check-in is from ${formatHora(site.checkIn, lang)} and check-out is at ${formatHora(site.checkOut, lang)}.`,
    ),
  ];

  return (
    <div className="mx-auto max-w-2xl">
      <TrackEvent
        name="reservation_request"
        unaVez={folio}
        params={{ casa: ficha?.slug, value: total > 0 ? total : undefined, currency: "MXN", arrival, departure, personas: personas || undefined, idioma: lang }}
      />
      <div className="rounded-card bg-crema-50 p-5 shadow-card sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-arena-600">{t("Folio", "Reference")}</p>
            <p className="mt-1 font-display text-3xl leading-none text-laguna-900">{folio}</p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-pill bg-selva-600 px-3 py-1 text-xs font-medium text-crema-50">
            <Icon name="check" size={14} /> {t("Fechas apartadas", "Dates on hold")}
          </span>
        </div>

        {estancia ? (
          <dl className="mt-5 divide-y divide-crema-200 text-sm">
            <Fila label={t("Casa", "House")} valor={ficha.nombre} />
            <Fila label={t("Llegada", "Check-in")} valor={`${formatDateLong(arrival, lang)} · ${formatHora(site.checkIn, lang)}`} />
            <Fila label={t("Salida", "Check-out")} valor={`${formatDateLong(departure, lang)} · ${formatHora(site.checkOut, lang)}`} />
            {personas > 0 ? <Fila label={t("Personas", "Guests")} valor={plural(personas, t("persona", "guest"), t("personas", "guests"), lang)} /> : null}
            {total > 0 ? <Fila label="Total" valor={t(formatMXN(total), `${formatMXN(total)} MXN`)} /> : null}
          </dl>
        ) : null}

        <h2 className="mt-6 text-h3">{t("¿Qué sigue?", "What's next?")}</h2>
        <ol className="mt-3 space-y-2.5 text-ink-700">
          {pasos.map((p, i) => (
            <li key={p} className="flex gap-3">
              <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-arena-500 text-xs font-medium text-laguna-950">{i + 1}</span>
              <span>{p}</span>
            </li>
          ))}
        </ol>

        <div className="mt-6 flex flex-wrap gap-2">
          <Button href={whatsappUrl(texto)} variant="whatsapp">
            <Icon name="whatsapp" size={20} /> {t("Escribir por WhatsApp", "Message us on WhatsApp")}
          </Button>
          <Button href={href("/")} variant="secondary">
            {t("Volver al inicio", "Back to home")}
          </Button>
        </div>
        <p className="mt-4 text-xs text-ink-500">
          {t("Guarda tu folio. Si en 24 horas no te hemos escrito, mándanos un WhatsApp.", "Keep your reference number. If you haven't heard from us within 24 hours, send us a WhatsApp.")}
        </p>
      </div>
    </div>
  );
}

function Fila({ label, valor }: { label: string; valor: string }) {
  return (
    <div className="flex justify-between gap-4 py-2">
      <dt className="text-ink-500">{label}</dt>
      <dd className="text-right text-ink-900">{valor}</dd>
    </div>
  );
}
