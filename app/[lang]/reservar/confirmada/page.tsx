import { TrackEvent } from "@/components/analytics/TrackEvent";
import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";
import { EsperandoPago, PagarAnticipo } from "@/components/reservar/PagarAnticipo";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { PageHero } from "@/components/ui/PageHero";
import { Section } from "@/components/ui/Section";
import { isCasaSlug, isIsoDate } from "@/lib/beds24/client";
import { getCasa } from "@/lib/content";
import { formatDateLong, formatMXN, plural } from "@/lib/format";
import type { T } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n-server";
import { isMercadoPagoConfigured } from "@/lib/mercadopago";
import { pageMeta } from "@/lib/meta";
import { consultarReserva } from "@/lib/n8n";
import { anticipo, esFolio, formatHora } from "@/lib/reserva";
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

type Pago = "ok" | "pendiente" | "fallo" | null;

export default async function ConfirmadaPage({ searchParams }: PageProps<"/[lang]/reservar/confirmada">) {
  const { t } = await getI18n();
  return (
    <Suspense
      fallback={
        <Marco t={t}>
          <div className="mx-auto h-80 max-w-2xl animate-pulse rounded-card bg-crema-200/60" />
        </Marco>
      }
    >
      <Detalle searchParams={searchParams} />
    </Suspense>
  );
}

/** Hero plus content: the title depends on whether the deposit is already in. */
function Marco({ t, estado, children }: { t: T; estado?: string; children: ReactNode }) {
  const [title, lede] =
    estado === "confirmada"
      ? [t("¡Tu reserva está confirmada!", "Your booking is confirmed!"), t("Recibimos tu anticipo. Te escribimos por WhatsApp con las indicaciones para llegar.", "We received your deposit. We'll message you on WhatsApp with directions.")]
      : estado === "cancelada"
        ? [t("Esta reserva está cancelada", "This booking is canceled"), t("Las fechas ya no están apartadas.", "The dates are no longer on hold.")]
        : [t("¡Recibimos tu solicitud!", "We got your request!"), t("Tus fechas ya quedaron apartadas. Te escribimos por WhatsApp para confirmar.", "Your dates are on hold. We'll message you on WhatsApp to confirm.")];
  return (
    <>
      <PageHero eyebrow={t("Reservar", "Book")} title={title} lede={lede} />
      <Section compact>{children}</Section>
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
      <Marco t={t}>
        <div className="mx-auto max-w-xl rounded-card bg-crema-50 p-5 shadow-card sm:p-6">
          <p className="text-ink-700">{t("Para reservar, empieza eligiendo tus fechas.", "To book, start by picking your dates.")}</p>
          <Button href={href("/reservar")} size="sm" className="mt-4">
            <Icon name="calendario" size={18} /> {t("Buscar fechas", "Search dates")}
          </Button>
        </div>
      </Marco>
    );
  }

  // `pago` only says which button brought the guest back from Mercado Pago; whether
  // the deposit is in comes from the booking itself.
  const pagoParam = first(sp.pago);
  const pago: Pago = pagoParam === "ok" || pagoParam === "pendiente" || pagoParam === "fallo" ? pagoParam : null;
  const consulta = isMercadoPagoConfigured() && esFolio(folio) ? await consultarReserva(folio) : null;
  const reserva = consulta && typeof consulta === "object" ? consulta : null;
  const confirmada = reserva?.estado === "confirmada";
  const cancelada = reserva?.estado === "cancelada";
  const esperando = !confirmada && !cancelada && (pago === "ok" || pago === "pendiente");
  const pagable = Boolean(reserva?.pagable) && !esperando;

  const estancia = ficha && isIsoDate(arrival) && isIsoDate(departure);
  const texto = confirmada
    ? t(`Hola, ya pagué el anticipo de mi reserva (folio ${folio}).`, `Hi, I've paid the deposit for my booking (reference ${folio}).`)
    : t(
        `Hola, acabo de enviar una solicitud de reserva en el sitio (folio ${folio})${ficha ? ` para ${ficha.nombre}` : ""}.`,
        `Hi, I just sent a booking request on the website (reference ${folio})${ficha ? ` for ${ficha.nombre}` : ""}.`,
      );
  const montoAnticipo = reserva?.anticipo ?? (total > 0 ? anticipo(total) : 0);
  const horario = t(
    `Entrada a partir de las ${site.checkIn} y salida a las ${site.checkOut}.`,
    `Check-in is from ${formatHora(site.checkIn, lang)} and check-out is at ${formatHora(site.checkOut, lang)}.`,
  );
  const pasos = confirmada
    ? [
        t("Te mandamos por WhatsApp las indicaciones para llegar.", "We'll send you directions on WhatsApp."),
        t("El 50\u00a0% restante se paga a tu llegada, en efectivo o por transferencia.", "The remaining 50% is paid on arrival, in cash or by transfer."),
        horario,
      ]
    : esperando
      ? [t("Al aprobarse el pago, tu reserva queda confirmada y te mandamos las indicaciones para llegar.", "Once the payment is approved, your booking is confirmed and we'll send you directions to get here."), horario]
      : [
        pagable
          ? t("Paga el anticipo aquí mismo o por transferencia; Beatriz te escribe por WhatsApp al número que nos diste.", "Pay the deposit right here or by bank transfer; Beatriz will message you on WhatsApp at the number you gave us.")
          : t(
              `Beatriz te escribe por WhatsApp al número que nos diste para el anticipo del 50 %${montoAnticipo > 0 ? ` (${formatMXN(montoAnticipo)})` : ""}.`,
              `Beatriz will message you on WhatsApp at the number you gave us about the 50% deposit${montoAnticipo > 0 ? ` (${formatMXN(montoAnticipo)} MXN)` : ""}.`,
            ),
        t(
          "Con el anticipo tu reserva queda confirmada y te mandamos las indicaciones para llegar.",
          "Once the deposit is paid, your booking is confirmed and we'll send you directions to get here.",
        ),
        horario,
      ];

  return (
    <Marco t={t} estado={reserva?.estado}>
      <div className="mx-auto max-w-2xl">
        {/* Coming back from Mercado Pago can be a new tab: that is not another request. */}
        {pago || confirmada || cancelada ? null : (
          <TrackEvent
            name="reservation_request"
            unaVez={folio}
            params={{ casa: ficha?.slug, value: total > 0 ? total : undefined, currency: "MXN", arrival, departure, personas: personas || undefined, idioma: lang }}
          />
        )}
        {confirmada && pago ? <TrackEvent name="deposit_paid" unaVez={folio} params={{ casa: ficha?.slug, value: montoAnticipo, currency: "MXN", idioma: lang }} /> : null}
        <div className="rounded-card bg-crema-50 p-5 shadow-card sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.18em] text-arena-600">{t("Folio", "Reference")}</p>
              <p className="mt-1 font-display text-3xl leading-none text-laguna-900">{folio}</p>
            </div>
            {cancelada ? null : (
              <span className="inline-flex items-center gap-1.5 rounded-pill bg-selva-600 px-3 py-1 text-xs font-medium text-crema-50">
                <Icon name="check" size={14} /> {confirmada ? t("Reserva confirmada", "Booking confirmed") : t("Fechas apartadas", "Dates on hold")}
              </span>
            )}
          </div>

          {estancia ? (
            <dl className="mt-5 divide-y divide-crema-200 text-sm">
              <Fila label={t("Casa", "House")} valor={ficha.nombre} />
              <Fila label={t("Llegada", "Check-in")} valor={`${formatDateLong(arrival, lang)} · ${formatHora(site.checkIn, lang)}`} />
              <Fila label={t("Salida", "Check-out")} valor={`${formatDateLong(departure, lang)} · ${formatHora(site.checkOut, lang)}`} />
              {personas > 0 ? <Fila label={t("Personas", "Guests")} valor={plural(personas, t("persona", "guest"), t("personas", "guests"), lang)} /> : null}
              {total > 0 ? <Fila label="Total" valor={t(formatMXN(total), `${formatMXN(total)} MXN`)} /> : null}
              {confirmada && montoAnticipo > 0 ? <Fila label={t("Anticipo pagado", "Deposit paid")} valor={t(formatMXN(montoAnticipo), `${formatMXN(montoAnticipo)} MXN`)} /> : null}
            </dl>
          ) : null}

          {esperando ? <EsperandoPago pendiente={pago === "pendiente"} /> : null}
          {pago === "fallo" && pagable ? (
            <p role="alert" className="mt-6 text-sm text-arena-700">
              {t("El pago no se completó. Tus fechas siguen apartadas: puedes intentarlo otra vez o pagar por transferencia.", "The payment didn't go through. Your dates are still on hold: you can try again or pay by bank transfer.")}
            </p>
          ) : null}
          {pagable && reserva ? (
            <PagarAnticipo
              folio={folio}
              monto={formatMXN(reserva.anticipo)}
              estancia={{ casa: casa ?? "", arrival: arrival ?? "", departure: departure ?? "", personas: String(personas || ""), total: String(total || "") }}
            />
          ) : null}

          {cancelada ? (
            <p className="mt-6 text-ink-700">{t("Si crees que es un error, escríbenos con tu folio.", "If you think this is a mistake, message us with your reference number.")}</p>
          ) : (
            <>
              <h2 className="mt-6 text-h3">{t("¿Qué sigue?", "What's next?")}</h2>
              <ol className="mt-3 space-y-2.5 text-ink-700">
                {pasos.map((p, i) => (
                  <li key={p} className="flex gap-3">
                    <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-arena-500 text-xs font-medium text-laguna-950">{i + 1}</span>
                    <span>{p}</span>
                  </li>
                ))}
              </ol>
            </>
          )}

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
    </Marco>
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
