/**
 * Retreat packages from Bea's 2027 proposal (VolcanLagunaRetiro2027.pdf).
 * One source for the retreat page, the quote form and its server action.
 * Prices are per participant, 3 days / 2 nights, in MXN.
 */

import { addDays, dayOfWeek, type CasaSlug, type DiaCalendario } from "./beds24/client";
import type { Lang } from "./i18n";

export type PaqueteId = "mangos" | "santuario" | "deluxe";

export type Paquete = {
  id: PaqueteId;
  nombre: string;
  casas: string;
  precio: number;
  /** Paying participants needed to hold the retreat. */
  minimo: number;
  /** Total people the houses sleep, organizers and facilitators included. */
  maximo: number;
  /** Free places for facilitators at the minimum and at the larger group. */
  cortesias: string;
  /** Whole houses the package takes in Beds24. */
  slugs: CasaSlug[];
  /** English text for the site (the Spanish fields above go to the staff). */
  en: { nombre: string; casas: string; cortesias: string };
};

export const PAQUETES: Paquete[] = [
  {
    id: "mangos",
    nombre: "Versión Mangos",
    casas: "Casa Los Mangos y Casa Moringa",
    precio: 6500,
    minimo: 12,
    maximo: 17,
    cortesias: "12 participantes + 1 cortesía para tallerista · 15 participantes + 2 cortesías",
    slugs: ["los-mangos", "moringa"],
    en: {
      nombre: "Mangos Package",
      casas: "Casa Los Mangos and Casa Moringa",
      cortesias: "12 participants + 1 complimentary spot for the facilitator · 15 participants + 2 complimentary spots",
    },
  },
  {
    id: "santuario",
    nombre: "Versión Santuario",
    casas: "Casa Santuario y Casa Moringa",
    precio: 8500,
    minimo: 10,
    maximo: 14,
    cortesias: "10 participantes + 1 cortesía para tallerista · 12 participantes + 2 cortesías",
    slugs: ["santuario", "moringa"],
    en: {
      nombre: "Santuario Package",
      casas: "Casa Santuario and Casa Moringa",
      cortesias: "10 participants + 1 complimentary spot for the facilitator · 12 participants + 2 complimentary spots",
    },
  },
  {
    id: "deluxe",
    nombre: "Versión Deluxe",
    casas: "Casa Los Mangos, Casa Moringa y Casa Santuario",
    precio: 9300,
    minimo: 15,
    maximo: 21,
    cortesias: "15 participantes + 2 cortesías para tallerista · 18 participantes + 3 cortesías",
    slugs: ["los-mangos", "moringa", "santuario"],
    en: {
      nombre: "Deluxe Package",
      casas: "Casa Los Mangos, Casa Moringa and Casa Santuario",
      cortesias: "15 participants + 2 complimentary spots for facilitators · 18 participants + 3 complimentary spots",
    },
  },
];

/** Extra night: lodging, dinner and breakfast, per participant. */
export const DIA_EXTRA = 2300;

export const EXPERIENCIAS = [
  { id: "temazcal", nombre: "Temazcal", detalle: "$300 por persona · mínimo 10 personas", en: { nombre: "Temazcal", detalle: "$300 MXN per person · 10-person minimum" } },
  { id: "masaje", nombre: "Masaje relajante", detalle: "$800 por persona · mínimo 2 personas", en: { nombre: "Relaxing massage", detalle: "$800 MXN per person · 2-person minimum" } },
  { id: "cascadas", nombre: "Caminata a las cascadas", detalle: "$600 por persona · mínimo 10 personas", en: { nombre: "Hike to the waterfalls", detalle: "$600 MXN per person · 10-person minimum" } },
  { id: "paddle", nombre: "Paddleboards", detalle: "2 tablas por 2 horas · $1,000", en: { nombre: "Paddleboards", detalle: "2 boards for 2 hours · $1,000 MXN" } },
  { id: "documentacion", nombre: "Documentación del retiro", detalle: "80 fotografías + video de 1 minuto · $8,000", en: { nombre: "Retreat photo & video", detalle: "80 photos + a 1-minute video · $8,000 MXN" } },
] as const;

/** Name, houses and complimentary spots of a package in `lang`. */
export function textosPaquete(p: Paquete, lang: Lang): { nombre: string; casas: string; cortesias: string } {
  return lang === "en" ? p.en : { nombre: p.nombre, casas: p.casas, cortesias: p.cortesias };
}

/** Name and detail of an add-on experience in `lang`. */
export function textosExperiencia(x: (typeof EXPERIENCIAS)[number], lang: Lang): { nombre: string; detalle: string } {
  return lang === "en" ? x.en : { nombre: x.nombre, detalle: x.detalle };
}

export type ExperienciaId = (typeof EXPERIENCIAS)[number]["id"];

/** Largest group the property takes (Deluxe). */
export const MAXIMO_RETIRO = Math.max(...PAQUETES.map((p) => p.maximo));

export function getPaquete(id: string | null | undefined): Paquete | null {
  return PAQUETES.find((p) => p.id === id) ?? null;
}

/** Smallest package whose capacity fits the group, if any. */
export function paqueteSugerido(participantes: number): Paquete | null {
  return [...PAQUETES].sort((a, b) => a.maximo - b.maximo).find((p) => participantes <= p.maximo) ?? null;
}

/** Estimate for the form: paying participants (at least the minimum) × price, plus extra nights. */
export function estimado(p: Paquete, participantes: number, diasExtra: number): number {
  const pagan = Math.max(participantes, p.minimo);
  return pagan * p.precio + pagan * DIA_EXTRA * Math.max(0, diasExtra);
}

/* ------------------------------------------------------- Fechas */

/** Houses any retreat can use: one Beds24 calendar call covers every package. */
export const CASAS_RETIRO: CasaSlug[] = ["los-mangos", "moringa", "santuario"];

/** Closest weekend offered: groups need weeks to fill (Bea recommends promoting 9 weeks ahead). */
export const ANTICIPACION_DIAS = 21;
/** How far ahead the weekend picker looks. */
export const HORIZONTE_DIAS = 300;

/**
 * Nights a Fri–Sun retreat needs free in every house of its package: Friday
 * and Saturday (the stay) and Sunday (the night kept free after every
 * departure, so the staff can clean).
 */
export function nochesRetiro(viernes: string): string[] {
  return [viernes, addDays(viernes, 1), addDays(viernes, 2)];
}

/** A weekend and which packages fit it. Plain data: it goes to the client form. */
export type FinDeSemana = { viernes: string; libre: Record<PaqueteId, boolean> };

export function paqueteLibre(p: Paquete, viernes: string, calendarios: Partial<Record<CasaSlug, DiaCalendario[]>>): boolean {
  return p.slugs.every((slug) => {
    const porFecha = new Map((calendarios[slug] ?? []).map((n) => [n.fecha, n.disponible]));
    return nochesRetiro(viernes).every((f) => porFecha.get(f) === true);
  });
}

/** Every Friday from `desde` until `hasta` (Sunday night included), with the packages that fit. */
export function finesDeSemana(desde: string, hasta: string, calendarios: Partial<Record<CasaSlug, DiaCalendario[]>>): FinDeSemana[] {
  let viernes = addDays(desde, (5 - dayOfWeek(desde) + 7) % 7);
  const out: FinDeSemana[] = [];
  for (; addDays(viernes, 2) <= hasta; viernes = addDays(viernes, 7)) {
    const libre = Object.fromEntries(PAQUETES.map((p) => [p.id, paqueteLibre(p, viernes, calendarios)])) as Record<PaqueteId, boolean>;
    out.push({ viernes, libre });
  }
  return out;
}

/**
 * "vie 12 al dom 14 de marzo de 2027" (or across months: "vie 30 de abril al dom 2 de mayo de 2027").
 * English: "Fri, March 12 – Sun, March 14, 2027". Spanish is the default: the
 * staff's WhatsApp summary always uses it.
 */
export function nombreFinDeSemana(viernes: string, lang: Lang = "es"): string {
  const domingo = addDays(viernes, 2);
  const dia = (f: string) => Number(f.slice(8));
  const anio = domingo.slice(0, 4);
  if (lang === "en") {
    const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    const month = (f: string) => MONTHS[Number(f.slice(5, 7)) - 1];
    return `Fri, ${month(viernes)} ${dia(viernes)} – Sun, ${month(domingo)} ${dia(domingo)}, ${anio}`;
  }
  const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  const mes = (f: string) => MESES[Number(f.slice(5, 7)) - 1];
  return mes(viernes) === mes(domingo)
    ? `vie ${dia(viernes)} al dom ${dia(domingo)} de ${mes(domingo)} de ${anio}`
    : `vie ${dia(viernes)} de ${mes(viernes)} al dom ${dia(domingo)} de ${mes(domingo)} de ${anio}`;
}
