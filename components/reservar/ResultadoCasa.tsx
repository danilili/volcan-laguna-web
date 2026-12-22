import Image from "next/image";
import Link from "next/link";
import { CasaDatos } from "@/components/sections/CasaDatos";
import { Button } from "@/components/ui/Button";
import { trackAttrs } from "@/lib/analytics";
import { Icon } from "@/components/ui/Icon";
import type { Busqueda, EstadoResultado, Resultado } from "@/lib/busqueda";
import { addDays } from "@/lib/beds24/client";
import { cn } from "@/lib/cn";
import { getImagen } from "@/lib/content";
import { formatDateLong, formatMXN, plural } from "@/lib/format";
import { localePath, makeT, type Lang } from "@/lib/i18n";
import { anticipo, buildConfirmarUrl, formatHora } from "@/lib/reserva";
import { site, whatsappUrl } from "@/lib/site";

/** Why a house cannot be booked, in the visitor's words. */
function motivo(estado: EstadoResultado, r: Resultado, lang: Lang): string {
  const t = makeT(lang);
  switch (estado) {
    case "capacidad":
      return t(`Recibe hasta ${plural(r.casa.capacidad, "persona", "personas")}.`, `Sleeps up to ${plural(r.casa.capacidad, "guest", "guests", lang)}.`);
    case "ocupada":
      return t("Ocupada en esas fechas.", "Booked on those dates.");
    case "fin-de-semana":
      return t(
        "Este fin de semana aún no se abre para 4 personas: se abre una semana antes, si la casa completa sigue libre.",
        "This weekend isn't open for 4 guests yet: it opens a week ahead if the whole house is still free.",
      );
    case "minimo":
      return t(
        `Estancia mínima de ${plural(r.minStay ?? 0, "noche", "noches")} en esas fechas.`,
        `Minimum stay of ${plural(r.minStay ?? 0, "night", "nights", lang)} on those dates.`,
      );
    default:
      return t("No disponible en esas fechas.", "Not available on those dates.");
  }
}

export function buildReservaUrl(r: Resultado, b: Busqueda, lang: Lang = "es"): string {
  const q = new URLSearchParams({ casa: r.slug, arrival: b.arrival, departure: b.departure, personas: String(b.personas) });
  return localePath(lang, `/reservar?${q}`);
}

export function ResultadoCasa({ r, busqueda, destacada = false, lang = "es" }: { r: Resultado; busqueda: Busqueda; destacada?: boolean; lang?: Lang }) {
  const t = makeT(lang);
  const img = getImagen(r.casa.imagenPrincipal, r.casa.nombre, lang);
  const disponible = r.estado === "disponible" && r.total !== null;
  const fechas = t(
    `del ${formatDateLong(busqueda.arrival)} al ${formatDateLong(busqueda.departure)}`,
    `from ${formatDateLong(busqueda.arrival, lang)} to ${formatDateLong(busqueda.departure, lang)}`,
  );
  const personas = plural(busqueda.personas, t("persona", "guest"), t("personas", "guests"), lang);

  return (
    <article
      className={cn(
        "grid grid-cols-[7rem_minmax(0,1fr)] overflow-hidden rounded-card bg-crema-50 shadow-card sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]",
        !disponible && "opacity-90",
        destacada && "ring-2 ring-arena-500",
      )}
    >
      <Link
        href={localePath(lang, `/casas/${r.casa.slug}`)}
        className="relative block min-h-40 sm:row-span-2 sm:min-h-[220px]"
        aria-label={t(`Ver ${r.casa.nombre}`, `View ${r.casa.nombre}`)}
      >
        <Image src={img.src} alt={img.alt} fill sizes="(min-width: 640px) 40vw, 112px" className={cn("object-cover", !disponible && "grayscale-[0.4]")} />
        <span
          className={cn(
            "absolute top-2 left-2 rounded-pill px-2 py-1 text-[11px] font-medium whitespace-nowrap sm:top-3 sm:left-3 sm:px-2.5 sm:text-xs",
            disponible ? "bg-selva-600 text-crema-50" : "bg-crema-50/90 text-ink-700",
          )}
        >
          {disponible
            ? t("Disponible", "Available")
            : r.estado === "fin-de-semana"
              ? t("Aún no se abre", "Not open yet")
              : r.estado === "minimo"
                ? t(`Mín. ${plural(r.minStay ?? 0, "noche", "noches")}`, `${r.minStay ?? 0}-night min.`)
                : t("No disponible", "Not available")}
        </span>
      </Link>

      <div className="p-3.5 sm:p-5 sm:pb-0">
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
          <div>
            <h3 className="font-display text-xl leading-tight text-laguna-900 sm:text-2xl">{r.casa.nombre}</h3>
            <CasaDatos capacidad={r.casa.capacidad} recamaras={r.casa.recamaras} banos={r.casa.banos} className="mt-1.5" lang={lang} />
          </div>
          {disponible ? (
            <p className="mt-1.5 sm:mt-0 sm:text-right">
              <span className="block font-display text-2xl leading-none text-laguna-900 sm:text-3xl">{formatMXN(r.total!)}</span>
              <span className="mt-1 block text-xs text-ink-500">
                {t("total", "total MXN")} · {plural(busqueda.noches, t("noche", "night"), t("noches", "nights"), lang)}
              </span>
              <span className="mt-1 block text-sm text-ink-700">
                {t("Anticipo 50 %:", "50% deposit:")} <span className="font-medium text-ink-900">{formatMXN(anticipo(r.total!))}</span>
              </span>
            </p>
          ) : null}
        </div>

        {disponible ? (
          <p className="mt-3 hidden text-sm text-ink-700 sm:block">
            {r.casa.slug.endsWith("-para-4")
              ? t(`Hasta 4 personas en ${plural(r.casa.recamaras, "recámara", "recámaras")}`, `Up to 4 guests in ${plural(r.casa.recamaras, "bedroom", "bedrooms", lang)}`)
              : t("Casa completa para tu grupo", "The whole house for your group")}{" "}
            {fechas}.{" "}
            {lang === "en" ? `Check-in ${formatHora(site.checkIn, lang)}, check-out ${formatHora(site.checkOut, lang)}.` : "Entrada 13:00, salida 15:00."}
          </p>
        ) : (
          <p className="mt-3 text-sm text-ink-700">{motivo(r.estado, r, lang)}</p>
        )}

      </div>
      <div className="col-span-2 flex flex-wrap content-end gap-2 p-3.5 pt-3 sm:col-span-1 sm:col-start-2 sm:p-5 sm:pt-4">
          {disponible ? (
            <>
              <Button
                href={buildConfirmarUrl({ casa: r.slug, arrival: busqueda.arrival, departure: busqueda.departure, personas: busqueda.personas }, lang)}
                prefetch={false}
                size="sm"
                {...trackAttrs("select_house", { casa: r.slug, value: r.total ?? undefined, currency: "MXN", noches: busqueda.noches, personas: busqueda.personas })}
              >
                {t("Reservar", "Book")} <Icon name="flecha" size={18} />
              </Button>
              <Button
                href={whatsappUrl(
                  t(
                    `Hola, quiero reservar ${r.casa.nombre} ${fechas} para ${personas}. Total ${formatMXN(r.total!)}.`,
                    `Hi, I'd like to book ${r.casa.nombre} ${fechas} for ${personas}. Total ${formatMXN(r.total!)} MXN.`,
                  ),
                )}
                variant="whatsapp"
                size="sm"
              >
                <Icon name="whatsapp" size={18} /> {t("Por WhatsApp", "Via WhatsApp")}
              </Button>
              <Button href={buildReservaUrl(r, busqueda, lang)} prefetch={false} variant="ghost" size="sm">
                <Icon name="calendario" size={18} /> {t("Calendario", "Calendar")}
              </Button>
            </>
          ) : r.estado === "fin-de-semana" ? (
            <>
              <Button
                href={whatsappUrl(
                  t(
                    `Hola, me interesa ${r.casa.nombre} ${fechas} para ${personas}. ¿Me avisan si se abre el fin de semana?`,
                    `Hi, I'm interested in ${r.casa.nombre} ${fechas} for ${personas}. Could you let me know if the weekend opens up?`,
                  ),
                )}
                variant="whatsapp"
                size="sm"
              >
                <Icon name="whatsapp" size={18} /> {t("Avísenme si se abre", "Let me know if it opens")}
              </Button>
              <Button href={buildReservaUrl(r, busqueda, lang)} prefetch={false} variant="secondary" size="sm">
                {t("Ver calendario", "See calendar")}
              </Button>
            </>
          ) : r.estado === "minimo" && r.minStay && r.minimoLibre ? (
            <>
              <Button href={buildReservaUrl(r, { ...busqueda, departure: addDays(busqueda.arrival, r.minStay) }, lang)} prefetch={false} size="sm">
                {t("Buscar", "Search")} {plural(r.minStay, t("noche", "night"), t("noches", "nights"), lang)} <Icon name="flecha" size={18} />
              </Button>
              <Button href={buildReservaUrl(r, busqueda, lang)} prefetch={false} variant="ghost" size="sm">
                <Icon name="calendario" size={18} /> {t("Calendario", "Calendar")}
              </Button>
            </>
          ) : (
            <Button href={buildReservaUrl(r, busqueda, lang)} prefetch={false} variant="secondary" size="sm">
              <Icon name="calendario" size={18} /> {t("Ver otras fechas", "See other dates")}
            </Button>
          )}
      </div>
    </article>
  );
}
