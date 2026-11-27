/**
 * Retreat packages from Bea's 2027 proposal (VolcanLagunaRetiro2027.pdf).
 * One source for the retreat page, the quote form and its server action.
 * Prices are per participant, 3 days / 2 nights, in MXN.
 */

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
  },
  {
    id: "santuario",
    nombre: "Versión Santuario",
    casas: "Casa Santuario y Casa Moringa",
    precio: 8500,
    minimo: 10,
    maximo: 14,
    cortesias: "10 participantes + 1 cortesía para tallerista · 12 participantes + 2 cortesías",
  },
  {
    id: "deluxe",
    nombre: "Versión Deluxe",
    casas: "Casa Los Mangos, Casa Moringa y Casa Santuario",
    precio: 9300,
    minimo: 15,
    maximo: 21,
    cortesias: "15 participantes + 2 cortesías para tallerista · 18 participantes + 3 cortesías",
  },
];

/** Extra night: lodging, dinner and breakfast, per participant. */
export const DIA_EXTRA = 2300;

export const EXPERIENCIAS = [
  { id: "temazcal", nombre: "Temazcal", detalle: "$300 por persona · mínimo 10 personas" },
  { id: "masaje", nombre: "Masaje relajante", detalle: "$800 por persona · mínimo 2 personas" },
  { id: "cascadas", nombre: "Caminata a las cascadas", detalle: "$600 por persona · mínimo 10 personas" },
  { id: "paddle", nombre: "Paddleboards", detalle: "2 tablas por 2 horas · $1,000" },
  { id: "documentacion", nombre: "Documentación del retiro", detalle: "80 fotografías + video de 1 minuto · $8,000" },
] as const;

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
