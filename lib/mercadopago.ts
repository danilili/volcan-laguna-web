/**
 * Mercado Pago (Checkout Pro on the Orders API): the site creates the order
 * for the 50 % deposit and sends the guest to `checkout_url`. The amount always
 * comes from the booking stored in Supabase (via n8n), never from the browser.
 * The payment counts only when the signed webhook arrives and the order, read
 * back from Mercado Pago, says so (app/api/mercadopago/webhook).
 *
 * The account that collects is whichever owns MP_ACCESS_TOKEN: changing it
 * means changing the two env vars, no code.
 */

import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";

const API = "https://api.mercadopago.com/v1/orders";
const TIMEOUT_MS = 12_000;
/** The dates are on hold for 24 h: the payment page lives as long. */
const VIGENCIA = "P1D";
/** Cash and ATM payments can take days to clear, longer than the hold. */
const SIN_EFECTIVO = ["ticket", "atm"];

/** Both are needed: without the webhook secret a payment would never confirm the booking. */
export function isMercadoPagoConfigured(): boolean {
  return Boolean(process.env.MP_ACCESS_TOKEN && process.env.MP_WEBHOOK_SECRET);
}

export type OrdenMP = {
  id: string;
  status: string;
  folio: string;
  moneda: string;
  /** Pesos paid so far. */
  pagado: number;
};

export class MercadoPagoError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

async function llamar(url: string, init: RequestInit = {}): Promise<Record<string, unknown>> {
  const res = await fetch(url, {
    ...init,
    headers: { authorization: `Bearer ${process.env.MP_ACCESS_TOKEN}`, "content-type": "application/json", accept: "application/json", ...init.headers },
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    // Only the error codes: the body could echo the guest's email.
    const errores = Array.isArray(data.errors) ? data.errors.map((e) => (e as { code?: unknown })?.code).join(", ") : String(data.errorKey ?? data.error ?? "");
    throw new MercadoPagoError(`HTTP ${res.status} ${errores}`.trim(), res.status);
  }
  return data;
}

export type NuevaOrden = {
  folio: string;
  /** Whole pesos. */
  monto: number;
  titulo: string;
  correo: string;
  urls: { exito: string; pendiente: string; fallo: string };
};

/** Creates the order and returns the Mercado Pago page where the guest pays. */
export async function crearOrden(o: NuevaOrden): Promise<string> {
  const monto = o.monto.toFixed(2);
  const data = await llamar(API, {
    method: "POST",
    headers: { "x-idempotency-key": randomUUID() },
    body: JSON.stringify({
      type: "online",
      processing_mode: "manual",
      total_amount: monto,
      external_reference: o.folio,
      expiration_time: VIGENCIA,
      payer: { email: o.correo },
      items: [{ title: o.titulo.slice(0, 256), quantity: 1, unit_price: monto }],
      config: {
        statement_descriptor: "VOLCANLAGUNA",
        payment_method: { not_allowed_types: SIN_EFECTIVO },
        online: { success_url: o.urls.exito, pending_url: o.urls.pendiente, failure_url: o.urls.fallo, auto_return: "approved" },
      },
    }),
  });
  const url = typeof data.checkout_url === "string" ? data.checkout_url : "";
  if (!esUrlDePago(url)) throw new MercadoPagoError("respuesta sin checkout_url", 0);
  return url;
}

function esUrlDePago(url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === "https:" && /(^|\.)mercadopago\.com(\.[a-z]{2})?$/.test(u.hostname);
  } catch {
    return false;
  }
}

/** The order as Mercado Pago has it now, or null if it does not exist for this account. */
export async function leerOrden(id: string): Promise<OrdenMP | null> {
  let d: Record<string, unknown>;
  try {
    d = await llamar(`${API}/${encodeURIComponent(id)}`);
  } catch (e) {
    if (e instanceof MercadoPagoError && e.status === 404) return null;
    throw e;
  }
  return {
    id: String(d.id ?? ""),
    status: String(d.status ?? ""),
    folio: String(d.external_reference ?? ""),
    moneda: String(d.currency ?? ""),
    pagado: Number(d.total_paid_amount ?? 0),
  };
}

/** Orders made with test credentials: no real money behind them. */
export function esOrdenDePrueba(id: string): boolean {
  return id.toUpperCase().startsWith("ORDTST");
}

/**
 * Checks the `x-signature` header ("ts=…,v1=…"): HMAC-SHA256 of
 * `id:<data.id in lowercase>;request-id:<x-request-id>;ts:<ts>;`, skipping the
 * parts that did not arrive. No age limit on `ts`: the order is read back from
 * Mercado Pago and n8n records each one once, so a replay changes nothing.
 */
export function firmaValida(p: { firma: string | null; requestId: string | null; dataId: string | null }): boolean {
  const secreto = process.env.MP_WEBHOOK_SECRET;
  if (!secreto || !p.firma) return false;
  const partes = new Map(p.firma.split(",").map((x) => x.split("=", 2).map((y) => y.trim()) as [string, string]));
  const ts = partes.get("ts");
  const v1 = partes.get("v1");
  if (!ts || !v1) return false;
  const manifiesto = `${p.dataId ? `id:${p.dataId.toLowerCase()};` : ""}${p.requestId ? `request-id:${p.requestId};` : ""}ts:${ts};`;
  const esperada = Buffer.from(createHmac("sha256", secreto).update(manifiesto).digest("hex"));
  const dada = Buffer.from(v1);
  return esperada.length === dada.length && timingSafeEqual(esperada, dada);
}
