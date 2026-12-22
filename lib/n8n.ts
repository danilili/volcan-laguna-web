/**
 * Bridge to n8n for web bookings. The site never creates a reservation on its
 * own: it re-checks the offer against Beds24 and POSTs the request to the
 * "VL · reserva-web" webhook, which calls "VL · crear-reserva" (Supabase +
 * Beds24 + Google Calendar + WhatsApp to Bea) and answers with the folio.
 *
 * Contract (see the sticky note in VL · reserva-web):
 *   POST {casa, arrival, departure, personas, nombre, telefono, correo, total, origen: "web", mensaje}
 *   header X-VL-Web-Secret: N8N_WEBHOOK_SECRET
 *   200 {ok: true, reserva_id, folio, estado: "tentativa", resumen}
 *   409 {ok: false, error: "conflicto" | "ocupado" | "error", detalle}
 *   429 {ok: false, error: "limite", detalle}
 *   400 {ok: false, error: "datos_invalidos", detalle, errores}
 *   502 {ok: false, error: "reserva_fallida", detalle}
 */

import type { CasaSlug } from "./beds24/client";

/** Production URL of the webhook; N8N_BOOKING_WEBHOOK overrides it (e.g. the test URL). */
const DEFAULT_WEBHOOK = "https://reservalia.app.n8n.cloud/webhook/vl-reserva-web";
/** crear-reserva talks to Supabase, Beds24 and Google Calendar: give it time. */
const TIMEOUT_MS = 90_000;

export type SolicitudReserva = {
  casa: CasaSlug;
  arrival: string;
  departure: string;
  personas: number;
  nombre: string;
  telefono: string;
  correo: string;
  /** Total Beds24 quoted for the stay, in MXN. */
  total: number;
  mensaje: string;
};

export type ReservaCreada = { ok: true; reservaId: string; folio: string; estado: string; resumen: string };

export type ReservaError =
  | "datos_invalidos"
  | "conflicto"
  | "ocupado"
  | "sin_confirmar"
  | "limite"
  | "error"
  | "reserva_fallida"
  | "n8n_unavailable"
  | "n8n_not_configured";

export type ReservaRechazada = { ok: false; error: ReservaError; detalle: string; status: number };
export type RespuestaReserva = ReservaCreada | ReservaRechazada;

const ERRORES_N8N = new Set<ReservaError>(["datos_invalidos", "conflicto", "ocupado", "sin_confirmar", "limite", "error", "reserva_fallida"]);

export function isN8nConfigured(): boolean {
  return Boolean(process.env.N8N_WEBHOOK_SECRET);
}

export async function crearReservaWeb(solicitud: SolicitudReserva): Promise<RespuestaReserva> {
  const secret = process.env.N8N_WEBHOOK_SECRET;
  if (!secret) return { ok: false, error: "n8n_not_configured", detalle: "Falta N8N_WEBHOOK_SECRET.", status: 0 };
  const url = process.env.N8N_BOOKING_WEBHOOK || DEFAULT_WEBHOOK;

  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", "x-vl-web-secret": secret },
      body: JSON.stringify({ ...solicitud, origen: "web" }),
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (e) {
    console.error("[n8n] reserva-web no respondió", e instanceof Error ? e.message : e);
    return { ok: false, error: "n8n_unavailable", detalle: "n8n no respondió.", status: 0 };
  }

  const texto = await res.text();
  let data: Record<string, unknown> = {};
  try {
    data = texto ? (JSON.parse(texto) as Record<string, unknown>) : {};
  } catch {
    // Not JSON: n8n's own error page (inactive workflow, wrong secret).
  }

  if (res.ok && data.ok === true) {
    return {
      ok: true,
      reservaId: String(data.reserva_id ?? ""),
      folio: String(data.folio ?? data.reserva_id ?? "").slice(0, 12),
      estado: String(data.estado ?? "tentativa"),
      resumen: String(data.resumen ?? ""),
    };
  }

  const reportado = typeof data.error === "string" ? (data.error as ReservaError) : null;
  const error: ReservaError = reportado && ERRORES_N8N.has(reportado) ? reportado : "n8n_unavailable";
  console.error("[n8n] reserva rechazada", res.status, reportado ?? texto.slice(0, 200));
  return { ok: false, error, detalle: typeof data.detalle === "string" ? data.detalle : "", status: res.status };
}

/* ------------------------------------------------- Deposit (Mercado Pago) */

/**
 * "VL · pago-web", same secret header. N8N_PAYMENT_WEBHOOK overrides the URL.
 *   {accion: "consultar", folio}
 *     200 {ok: true, encontrada, estado, anticipo, casa, fechas, vigente}
 *   {accion: "registrar", folio, orden, estado: "pagado" | "devuelto" | "contracargo", monto, prueba}
 *     200 {ok: true, resultado: "confirmada" | "ya_registrado" | "revisar" | "anotado" | "no_encontrada"}
 * Registering twice the same order is safe: the second one answers "ya_registrado".
 */
const DEFAULT_PAYMENT_WEBHOOK = "https://n8n.reservalia.mx/webhook/vl-pago-web";

export type EstadoPago = "pagado" | "devuelto" | "contracargo";
export type ReservaPorPagar = { estado: string; anticipo: number; casa: string; fechas: string; pagable: boolean };

async function pagoWeb(body: Record<string, unknown>, timeout: number): Promise<Record<string, unknown> | null> {
  const secret = process.env.N8N_WEBHOOK_SECRET;
  if (!secret) return null;
  try {
    const res = await fetch(process.env.N8N_PAYMENT_WEBHOOK || DEFAULT_PAYMENT_WEBHOOK, {
      method: "POST",
      headers: { "content-type": "application/json", "x-vl-web-secret": secret },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(timeout),
    });
    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (res.ok && data.ok === true) return data;
    console.error("[n8n] pago-web", res.status, String(data.error ?? ""));
  } catch (e) {
    console.error("[n8n] pago-web no respondió", e instanceof Error ? e.message : e);
  }
  return null;
}

/** State and deposit of a web booking, from Supabase. "no_encontrada" and "sin_respuesta" are different answers. */
export async function consultarReserva(folio: string): Promise<ReservaPorPagar | "no_encontrada" | "sin_respuesta"> {
  const d = await pagoWeb({ accion: "consultar", folio }, 10_000);
  if (!d) return "sin_respuesta";
  if (d.encontrada !== true) return "no_encontrada";
  const estado = String(d.estado ?? "");
  const anticipo = Number(d.anticipo) || 0;
  return { estado, anticipo, casa: String(d.casa ?? ""), fechas: String(d.fechas ?? ""), pagable: estado === "tentativa" && d.vigente === true && anticipo > 0 };
}

export async function registrarPago(p: { folio: string; orden: string; estado: EstadoPago; monto: number; prueba: boolean }): Promise<{ ok: true; resultado: string } | { ok: false }> {
  const d = await pagoWeb({ accion: "registrar", ...p }, 20_000);
  return d ? { ok: true, resultado: String(d.resultado ?? "") } : { ok: false };
}

/* ---------------------------------------------------------- Retiros */

/** "VL · cotizacion-retiro": stores the request and sends it to Bea by WhatsApp. N8N_RETIRO_WEBHOOK overrides it. */
const DEFAULT_RETIRO_WEBHOOK = "https://reservalia.app.n8n.cloud/webhook/vl-cotizacion-retiro";

export type SolicitudRetiro = {
  nombre: string;
  telefono: string;
  correo: string;
  tipo: string;
  paquete: string;
  participantes: number;
  fechas: string;
  diasExtra: number;
  experiencias: string[];
  estimado: number | null;
  mensaje: string;
};

export async function enviarCotizacionRetiro(solicitud: SolicitudRetiro): Promise<{ ok: true; folio: string } | { ok: false; status: number }> {
  const secret = process.env.N8N_WEBHOOK_SECRET;
  if (!secret) return { ok: false, status: 0 };
  const url = process.env.N8N_RETIRO_WEBHOOK || DEFAULT_RETIRO_WEBHOOK;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", "x-vl-web-secret": secret },
      body: JSON.stringify({ ...solicitud, origen: "web" }),
      cache: "no-store",
      signal: AbortSignal.timeout(30_000),
    });
    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (res.ok && data.ok === true) return { ok: true, folio: String(data.folio ?? "") };
    console.error("[n8n] cotización de retiro rechazada", res.status, JSON.stringify(data).slice(0, 200));
    return { ok: false, status: res.status };
  } catch (e) {
    console.error("[n8n] cotizacion-retiro no respondió", e instanceof Error ? e.message : e);
    return { ok: false, status: 0 };
  }
}

/* ------------------------------------------------------------ Newsletter */

/**
 * "VL · newsletter": stores the address in the n8n Data Table vl_newsletter
 * (no duplicates) and tells Bea on WhatsApp how close we are to the first 10.
 *   POST {correo, idioma, origen, pagina}, header X-VL-Web-Secret
 *   200 {ok: true, nuevo: boolean} · 400 {ok: false, error: "datos_invalidos"}
 */
const DEFAULT_NEWSLETTER_WEBHOOK = "https://reservalia.app.n8n.cloud/webhook/vl-newsletter";

export type SuscripcionNewsletter = { correo: string; idioma: "es" | "en"; origen: string; pagina: string };

export async function suscribirNewsletter(s: SuscripcionNewsletter): Promise<{ ok: true; nuevo: boolean } | { ok: false; status: number }> {
  const secret = process.env.N8N_WEBHOOK_SECRET;
  if (!secret) return { ok: false, status: 0 };
  const url = process.env.N8N_NEWSLETTER_WEBHOOK || DEFAULT_NEWSLETTER_WEBHOOK;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", "x-vl-web-secret": secret },
      body: JSON.stringify(s),
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    });
    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (res.ok && data.ok === true) return { ok: true, nuevo: data.nuevo !== false };
    console.error("[n8n] newsletter rechazada", res.status, JSON.stringify(data).slice(0, 200));
    return { ok: false, status: res.status };
  } catch (e) {
    console.error("[n8n] newsletter no respondió", e instanceof Error ? e.message : e);
    return { ok: false, status: 0 };
  }
}
