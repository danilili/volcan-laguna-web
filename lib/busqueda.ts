/**
 * Date search across the five houses. Beds24 is the only source of prices
 * and availability: the total comes straight from its offers and the
 * "why not" reasons are read from its calendar. Two Beds24 calls per search
 * (offers + calendar for all rooms), both cached ~1 minute.
 */

import { getCalendarios, getOfertasCasas } from "./beds24";
import { addDays, daysBetween, dayOfWeek, hoyISO, isCasaSlug, isIsoDate, ROOMS, type CasaSlug, type DiaCalendario } from "./beds24/client";
import { getCasas, type Casa } from "./content";
import { makeT, type Lang } from "./i18n";
import { site } from "./site";

export const MAX_NOCHES = 30;
export const MAX_PERSONAS = 12;
/** How far ahead the site searches. Past this, no Beds24 call is made (keeps crawlers from walking the calendar forever). */
export const MAX_DIAS_ADELANTE = 540;

export type Busqueda = {
  arrival: string;
  departure: string;
  noches: number;
  personas: number;
  /** House the visitor came from (/casas/[slug] → Reservar). */
  casa: CasaSlug | null;
};

export type BusquedaInput = { arrival?: string | null; departure?: string | null; personas?: string | number | null; casa?: string | null };

/** Validation problems in the visitor's words. `arrival`/`departure` missing is not an error: it means "no search yet". */
export type BusquedaError = { campo: "arrival" | "departure" | "personas"; mensaje: string };

export type BusquedaParse = { busqueda: Busqueda | null; errores: BusquedaError[]; casa: CasaSlug | null; personas: number; arrival: string | null; departure: string | null };

export function parseBusqueda(input: BusquedaInput, lang: Lang = "es"): BusquedaParse {
  const t = makeT(lang);
  const errores: BusquedaError[] = [];
  const casa = isCasaSlug(input.casa) ? input.casa : null;
  const hoy = hoyISO();

  const personasRaw = input.personas === undefined || input.personas === null || input.personas === "" ? 2 : Number(input.personas);
  const personas = Number.isInteger(personasRaw) && personasRaw >= 1 && personasRaw <= MAX_PERSONAS ? personasRaw : 2;
  if (personas !== personasRaw) errores.push({ campo: "personas", mensaje: t(`Indica entre 1 y ${MAX_PERSONAS} personas.`, `Choose between 1 and ${MAX_PERSONAS} guests.`) });

  const arrival = isIsoDate(input.arrival) ? input.arrival : null;
  const departure = isIsoDate(input.departure) ? input.departure : null;
  if (input.arrival && !arrival) errores.push({ campo: "arrival", mensaje: t("La fecha de llegada no es válida.", "The check-in date isn't valid.") });
  if (input.departure && !departure) errores.push({ campo: "departure", mensaje: t("La fecha de salida no es válida.", "The check-out date isn't valid.") });

  if (!arrival || !departure) return { busqueda: null, errores, casa, personas, arrival, departure };

  if (arrival < hoy) errores.push({ campo: "arrival", mensaje: t("La llegada no puede ser una fecha pasada.", "Check-in can't be in the past.") });
  else if (daysBetween(hoy, arrival) > MAX_DIAS_ADELANTE) errores.push({ campo: "arrival", mensaje: t("Por ahora solo recibimos reservas hasta 18 meses adelante. Escríbenos por WhatsApp.", "We only take bookings up to 18 months ahead for now. Message us on WhatsApp.") });
  const noches = daysBetween(arrival, departure);
  if (noches < 1) errores.push({ campo: "departure", mensaje: t("La salida debe ser después de la llegada.", "Check-out must be after check-in.") });
  else if (noches < site.minNights) errores.push({ campo: "departure", mensaje: t(`La estancia mínima es de ${site.minNights} noches.`, `The minimum stay is ${site.minNights} nights.`) });
  else if (noches > MAX_NOCHES) errores.push({ campo: "departure", mensaje: t(`Máximo ${MAX_NOCHES} noches por reserva.`, `Up to ${MAX_NOCHES} nights per booking.`) });

  if (errores.length) return { busqueda: null, errores, casa, personas, arrival, departure };
  return { busqueda: { arrival, departure, noches, personas, casa }, errores, casa, personas, arrival, departure };
}

export type EstadoResultado =
  /** Beds24 quoted it: `total` is the price for the whole stay. */
  | "disponible"
  /** More people than the house takes. Beds24 is not asked. */
  | "capacidad"
  /** At least one night is taken or blacked out. */
  | "ocupada"
  /** "Para 4" variant on a weekend Bea has not opened yet. */
  | "fin-de-semana"
  /** The stay is shorter than the minimum Beds24 asks for those nights. */
  | "minimo"
  /** Beds24 returned no offer and the calendar gives no clearer reason. */
  | "no-disponible";

export type Resultado = {
  casa: Casa;
  slug: CasaSlug;
  estado: EstadoResultado;
  total: number | null;
  ofertaId: number | null;
  /** Minimum nights: the arrival night's when bookable, what the whole stay needs when `estado` is "minimo". */
  minStay: number | null;
  /** "minimo" only: the house is also free for those `minStay` nights from the same arrival, so the search can be repeated. */
  minimoLibre: boolean;
};

/** Nights read from the calendar even for shorter stays, to check that the suggested minimum is really free (same single call). */
const NOCHES_CALENDARIO = 7;

const ORDEN: EstadoResultado[] = ["disponible", "fin-de-semana", "minimo", "ocupada", "capacidad", "no-disponible"];

/**
 * Runs the search (house names and photos in `lang`). Houses the visitor can book come first; the one they came
 * from (`busqueda.casa`) leads its group.
 */
export async function buscarCasas(busqueda: Busqueda, lang: Lang = "es"): Promise<Resultado[]> {
  const casas = getCasas(lang).filter((c): c is Casa & { slug: CasaSlug } => isCasaSlug(c.slug));
  const caben = casas.filter((c) => c.capacidad >= busqueda.personas).map((c) => c.slug);
  const ultimaNoche = addDays(busqueda.arrival, Math.max(busqueda.noches, NOCHES_CALENDARIO) - 1);

  const [ofertas, calendarios] = caben.length
    ? await Promise.all([
        getOfertasCasas(caben, busqueda.arrival, busqueda.departure, busqueda.personas),
        getCalendarios(caben, busqueda.arrival, ultimaNoche),
      ])
    : [{} as Record<CasaSlug, never[]>, {} as Record<CasaSlug, DiaCalendario[]>];

  const resultados = casas.map<Resultado>((casa) => {
    const slug = casa.slug;
    if (casa.capacidad < busqueda.personas) return { casa, slug, estado: "capacidad", total: null, ofertaId: null, minStay: null, minimoLibre: false };
    const oferta = (ofertas[slug] ?? []).find((o) => o.unidadesDisponibles > 0) ?? null;
    const noches = calendarios[slug] ?? [];
    const minStay = noches[0]?.minStay ?? null;
    if (oferta) return { casa, slug, estado: "disponible", total: oferta.total, ofertaId: oferta.offerId, minStay, minimoLibre: false };
    return { casa, slug, total: null, ofertaId: null, minStay, minimoLibre: false, ...razon(casa, busqueda, noches) };
  });

  return resultados.sort((a, b) => {
    const porEstado = ORDEN.indexOf(a.estado) - ORDEN.indexOf(b.estado);
    if (porEstado !== 0) return porEstado;
    if (a.slug === busqueda.casa) return -1;
    if (b.slug === busqueda.casa) return 1;
    return 0;
  });
}

/**
 * Why Beds24 made no offer. Every night of the stay carries its own minimum
 * (22 Dec asks for 2, 23 Dec for 3) and the highest one rules, so the needed
 * length grows until the nights it covers agree with it.
 */
function razon(casa: Casa, b: Busqueda, noches: DiaCalendario[]): Pick<Resultado, "estado"> & Partial<Pick<Resultado, "minStay" | "minimoLibre">> {
  const estancia = noches.slice(0, b.noches);
  if (!estancia.length) return { estado: "no-disponible" };
  if (estancia.some((n) => !n.disponible)) return { estado: "ocupada" };
  if (casa.padre && estancia.some((n) => (n.minStay ?? 0) >= 7 && [5, 6].includes(dayOfWeek(n.fecha)))) return { estado: "fin-de-semana" };
  if (estancia[0].override === "noCheckIn" || estancia[0].override === "noCheckInOrCheckOut") return { estado: "no-disponible" };

  let minimo = b.noches;
  for (;;) {
    const pide = Math.max(...noches.slice(0, minimo).map((n) => n.minStay ?? 0));
    if (pide <= minimo) break;
    minimo = pide;
  }
  if (minimo === b.noches) return { estado: "no-disponible" };
  const cubiertas = noches.slice(0, minimo);
  return { estado: "minimo", minStay: minimo, minimoLibre: cubiertas.length === minimo && cubiertas.every((n) => n.disponible) };
}

export const TODAS_LAS_CASAS = Object.keys(ROOMS) as CasaSlug[];
