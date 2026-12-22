import { json } from "@/lib/api";
import { esOrdenDePrueba, firmaValida, isMercadoPagoConfigured, leerOrden, type OrdenMP } from "@/lib/mercadopago";
import { registrarPago, type EstadoPago } from "@/lib/n8n";
import { esFolio } from "@/lib/reserva";

/**
 * POST /api/mercadopago/webhook: Mercado Pago tells us an order changed (topic
 * "order", set up in its panel). The notice is only a nudge: the order is read
 * back from Mercado Pago and n8n ("VL · pago-web") confirms the booking.
 *
 * 200 = done or nothing to do. Anything else makes Mercado Pago try again
 * (15 min, 30 min, 6 h…), which is what we want when n8n is down.
 */
export const maxDuration = 60;

/** Order statuses Bea must hear about; the rest (created, failed, expired…) change nothing. */
const ESTADOS: Record<string, EstadoPago> = { processed: "pagado", refunded: "devuelto", charged_back: "contracargo" };

export async function POST(req: Request) {
  if (!isMercadoPagoConfigured()) return json({ error: "not_configured" }, { status: 503 });
  const q = new URL(req.url).searchParams;
  const id = q.get("data.id") ?? "";
  if (!firmaValida({ firma: req.headers.get("x-signature"), requestId: req.headers.get("x-request-id"), dataId: id || null })) {
    console.warn("[mercadopago] aviso con firma inválida");
    return json({ error: "unauthorized" }, { status: 401 });
  }
  // Payments of the same account that are not Checkout Pro orders (and the panel's own test notice).
  if (!/^ORD[A-Z0-9]+$/i.test(id)) return json({ ok: true, ignorado: "no_es_orden" });

  let orden: OrdenMP | null;
  try {
    orden = await leerOrden(id.toUpperCase());
  } catch (e) {
    console.error("[mercadopago] no se pudo leer la orden", id, e instanceof Error ? e.message : e);
    return json({ error: "mercadopago_unavailable" }, { status: 502 });
  }
  if (!orden) return json({ ok: true, ignorado: "orden_desconocida" });

  const estado = ESTADOS[orden.status];
  if (!estado) return json({ ok: true, ignorado: "sin_cambio" });
  // The account may also collect for other businesses: only our folios, in pesos.
  if (!esFolio(orden.folio) || orden.moneda !== "MXN") return json({ ok: true, ignorado: "orden_ajena" });
  const prueba = esOrdenDePrueba(orden.id);
  if (prueba && process.env.VERCEL_ENV === "production") {
    console.warn("[mercadopago] orden de prueba en producción, ignorada", orden.id);
    return json({ ok: true, ignorado: "prueba" });
  }

  const r = await registrarPago({ folio: orden.folio, orden: orden.id, estado, monto: orden.pagado, prueba });
  if (!r.ok) {
    console.error("[mercadopago] n8n no registró el pago", orden.id, orden.folio);
    return json({ error: "n8n_unavailable" }, { status: 502 });
  }
  console.log("[mercadopago]", orden.id, orden.folio, estado, r.resultado);
  return json({ ok: true });
}
