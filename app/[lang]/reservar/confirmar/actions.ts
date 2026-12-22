"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { fetchOfertas, isBeds24Configured } from "@/lib/beds24/client";
import { parseBusqueda } from "@/lib/busqueda";
import { getCasa } from "@/lib/content";
import { revisarTokenFormulario } from "@/lib/form-token";
import { formatMXN } from "@/lib/format";
import { isLang, makeT, type T } from "@/lib/i18n";
import { crearReservaWeb, isN8nConfigured, type ReservaError } from "@/lib/n8n";
import { buildConfirmadaUrl, parseHuesped, type ErroresHuesped, type Huesped } from "@/lib/reserva";

/**
 * Booking form state. `general` is the message shown above the submit
 * button; the field keys go next to their inputs. On success the action
 * redirects to /reservar/confirmada (/en/… in English), so there is no success state here.
 */
export type EstadoReserva = {
  errores: ErroresHuesped & { general?: string };
  valores?: Partial<Huesped>;
  /** Someone took the dates: the form offers to look for others. */
  ocupado?: boolean;
};

/** Closing line of most errors: the guest can still book by WhatsApp. */
const apartamos = (t: T) => t("escríbenos por WhatsApp y la apartamos.", "message us on WhatsApp and we'll hold it for you.");

function mensajes(t: T): Record<ReservaError, string> {
  const APARTAMOS = apartamos(t);
  const fallo = t(`No pudimos registrar la reserva. Mejor ${APARTAMOS}`, `We couldn't register your booking. Please ${APARTAMOS}`);
  const sinSistema = t(`Nuestro sistema de reservas no responde en este momento. Mejor ${APARTAMOS}`, `Our booking system isn't responding right now. Please ${APARTAMOS}`);
  return {
    datos_invalidos: t("Revisa los datos del formulario.", "Please check the details in the form."),
    conflicto: t(`Esas fechas se acaban de ocupar. Prueba otras fechas o ${APARTAMOS}`, `Those dates were just booked. Try other dates or ${APARTAMOS}`),
    ocupado: t(`Esas fechas se acaban de ocupar en el calendario. Prueba otras fechas o ${APARTAMOS}`, `Those dates were just taken on the calendar. Try other dates or ${APARTAMOS}`),
    sin_confirmar: fallo,
    limite: t(`Ya tenemos varias solicitudes pendientes y no pudimos registrar esta. Mejor ${APARTAMOS}`, `We already have several pending requests and couldn't register this one. Please ${APARTAMOS}`),
    error: fallo,
    reserva_fallida: fallo,
    n8n_unavailable: sinSistema,
    n8n_not_configured: sinSistema,
  };
}

function texto(v: FormDataEntryValue | null): string | null {
  return typeof v === "string" ? v : null;
}

export async function reservar(_prev: EstadoReserva, fd: FormData): Promise<EstadoReserva> {
  // Server actions cannot read the URL: the form sends the language.
  const formLang = fd.get("lang");
  const lang = isLang(formLang) ? formLang : "es";
  const t = makeT(lang);
  const MENSAJES = mensajes(t);
  const APARTAMOS = apartamos(t);

  // Each request can block real dates: stop scripts before Beds24 and n8n hear about it.
  const trampa = texto(fd.get("sitio_web"));
  const token = revisarTokenFormulario(fd.get("token"));
  // Every answer carries what the guest typed: React resets the form after an action.
  const { huesped, errores } = parseHuesped(fd, lang);
  const enviado = { ...huesped, telefono: (texto(fd.get("telefono")) ?? "").slice(0, 30) };
  if (trampa || token === "invalido") {
    console.warn("[reservar] rechazada", trampa ? "trampa" : "token");
    return { errores: { general: t(`No pudimos enviar tu solicitud. Recarga la página o ${APARTAMOS}`, `We couldn't send your request. Reload the page or ${APARTAMOS}`) }, valores: enviado };
  }
  if (token === "rapido") return { errores: { general: t("Revisa tus datos y vuelve a enviar la solicitud.", "Please review your details and send the request again.") }, valores: enviado };
  if (token === "viejo") return { errores: { general: t("Esta página lleva mucho tiempo abierta. Recárgala para ver el precio actualizado.", "This page has been open for a while. Reload it to see the current price.") }, valores: enviado };

  const parsed = parseBusqueda({ arrival: texto(fd.get("arrival")), departure: texto(fd.get("departure")), personas: texto(fd.get("personas")), casa: texto(fd.get("casa")) }, lang);
  const b = parsed.busqueda;
  const casa = parsed.casa;
  const ficha = casa ? getCasa(casa, lang) : null;
  if (!b || !casa || !ficha) return { errores: { general: t("Las fechas de tu búsqueda ya no son válidas. Vuelve a buscar.", "The dates you searched for are no longer valid. Please search again.") }, valores: enviado };
  if (ficha.capacidad < b.personas) return { errores: { general: t(`${ficha.nombre} recibe hasta ${ficha.capacidad} personas.`, `${ficha.nombre} sleeps up to ${ficha.capacidad} guests.`) }, valores: enviado };

  if (Object.keys(errores).length) return { errores, valores: enviado };

  if (!isBeds24Configured() || !isN8nConfigured()) return { errores: { general: MENSAJES.n8n_not_configured }, valores: enviado };

  // Fresh quote, no cache: the price and the availability must hold at the moment of booking.
  let total: number | null;
  try {
    const ofertas = await fetchOfertas(casa, b.arrival, b.departure, b.personas);
    total = ofertas.find((o) => o.unidadesDisponibles > 0)?.total ?? null;
  } catch (e) {
    console.error("[reservar] cotización", e instanceof Error ? e.message : e);
    return { errores: { general: t(`No pudimos confirmar el precio con nuestro sistema de reservas. Inténtalo en un momento o ${APARTAMOS}`, `We couldn't confirm the price with our booking system. Try again in a moment or ${APARTAMOS}`) }, valores: enviado };
  }
  if (total === null) return { errores: { general: MENSAJES.ocupado }, valores: enviado, ocupado: true };

  // The guest confirms the number they saw; if Beds24 changed it meanwhile, say so instead of booking blind.
  const visto = Number(fd.get("total"));
  if (Number.isFinite(visto) && visto > 0 && Math.round(visto) !== Math.round(total)) {
    return { errores: { general: t(`El total cambió a ${formatMXN(total)}. Vuelve a la búsqueda para verlo actualizado antes de reservar.`, `The total changed to ${formatMXN(total)} MXN. Go back to the search to see the updated price before booking.`) }, valores: enviado };
  }

  const r = await crearReservaWeb({ casa, arrival: b.arrival, departure: b.departure, personas: b.personas, ...huesped, total });
  if (!r.ok) return { errores: { general: MENSAJES[r.error] }, valores: enviado, ocupado: r.error === "conflicto" || r.error === "ocupado" };

  // The nights are taken now: drop the cached calendars and offers before the redirect.
  updateTag("beds24");
  redirect(buildConfirmadaUrl({ casa, arrival: b.arrival, departure: b.departure, personas: b.personas, folio: r.folio, total }, lang));
}
