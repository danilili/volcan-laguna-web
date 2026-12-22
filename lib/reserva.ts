/**
 * Checkout helpers: the guest's contact details and the URLs between the
 * search, the confirmation form and the "received" page. Prices never come
 * from here (Beds24 quotes, n8n books).
 */

import type { CasaSlug } from "./beds24/client";
import { INTL, localePath, makeT, type Lang } from "./i18n";

export type Huesped = { nombre: string; telefono: string; correo: string; mensaje: string };
export type ErroresHuesped = Partial<Record<keyof Huesped, string>>;

const MAX = { nombre: 120, correo: 160, mensaje: 500 } as const;
const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function texto(v: FormDataEntryValue | null, max: number): string {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

/** Reads and validates the guest fields of the booking form. Messages are shown next to each field. */
export function parseHuesped(fd: FormData, lang: Lang = "es"): { huesped: Huesped; errores: ErroresHuesped } {
  const t = makeT(lang);
  const nombre = texto(fd.get("nombre"), MAX.nombre);
  const telefonoTexto = texto(fd.get("telefono"), 30);
  const telefono = telefonoTexto.replace(/\D/g, "");
  const correo = texto(fd.get("correo"), MAX.correo);
  const mensaje = texto(fd.get("mensaje"), MAX.mensaje);

  const errores: ErroresHuesped = {};
  if (nombre.length < 3) errores.nombre = t("Escribe tu nombre completo.", "Please enter your full name.");
  if (telefono.length < 10 || telefono.length > 15) errores.telefono = t("Escribe tu WhatsApp a 10 dígitos o, si es de otro país, con su clave (por ejemplo, +1).", "Enter your WhatsApp number with country code (for example, +1).");
  if (correo && !CORREO.test(correo)) errores.correo = t("Revisa el correo.", "Please check your email address.");

  return { huesped: { nombre, telefono, correo, mensaje }, errores };
}

export type ParamsReserva = { casa: CasaSlug; arrival: string; departure: string; personas: number };

export function buildConfirmarUrl(p: ParamsReserva, lang: Lang = "es"): string {
  const q = new URLSearchParams({ casa: p.casa, arrival: p.arrival, departure: p.departure, personas: String(p.personas) });
  return localePath(lang, `/reservar/confirmar?${q}`);
}

/** The "received" page gets the folio and the stay, never the guest's data. */
export function buildConfirmadaUrl(p: ParamsReserva & { folio: string; total: number }, lang: Lang = "es"): string {
  const q = new URLSearchParams({ folio: p.folio, casa: p.casa, arrival: p.arrival, departure: p.departure, personas: String(p.personas), total: String(Math.round(p.total)) });
  return localePath(lang, `/reservar/confirmada?${q}`);
}

/** Booking reference: the first 8 hex characters of the reservation id. */
export function esFolio(v: unknown): v is string {
  return typeof v === "string" && /^[0-9a-f]{8}$/.test(v);
}

export function esCorreo(v: string): boolean {
  return v.length <= 128 && CORREO.test(v);
}

/** Half the total, rounded to whole pesos: what Bea asks for to confirm. */
export function anticipo(total: number): number {
  return Math.round(total / 2);
}

/** Check-in/out hour: "13:00" stays as is in Spanish, "1:00 PM" in English. */
export function formatHora(hhmm: string, lang: Lang = "es"): string {
  if (lang === "es") return hhmm;
  const [h, m] = hhmm.split(":").map(Number);
  return new Intl.DateTimeFormat(INTL[lang], { hour: "numeric", minute: "2-digit", timeZone: "UTC" }).format(new Date(Date.UTC(2000, 0, 1, h, m)));
}
