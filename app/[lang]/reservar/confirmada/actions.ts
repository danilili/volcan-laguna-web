"use server";

import { redirect } from "next/navigation";
import { isCasaSlug, isIsoDate } from "@/lib/beds24/client";
import { isLang, localePath, makeT } from "@/lib/i18n";
import { crearOrden, isMercadoPagoConfigured } from "@/lib/mercadopago";
import { consultarReserva } from "@/lib/n8n";
import { buildConfirmadaUrl, esCorreo, esFolio } from "@/lib/reserva";
import { siteOrigin } from "@/lib/site";

export type EstadoPagoForm = { error?: string; errorCorreo?: string; correo?: string };

/**
 * Sends the guest to Mercado Pago to pay the deposit. The state and the amount
 * are read from the booking itself; the form only says which one (folio) and
 * where to come back.
 */
export async function pagarAnticipo(_prev: EstadoPagoForm, fd: FormData): Promise<EstadoPagoForm> {
  const campo = (k: string) => {
    const v = fd.get(k);
    return typeof v === "string" ? v.trim() : "";
  };
  const formLang = campo("lang");
  const lang = isLang(formLang) ? formLang : "es";
  const t = makeT(lang);
  const correo = campo("correo").slice(0, 160);
  const folio = campo("folio");
  const fallo = t("No pudimos abrir el pago. Inténtalo en un momento o escríbenos por WhatsApp para pagar por transferencia.", "We couldn't open the payment page. Try again in a moment, or message us on WhatsApp to pay by bank transfer.");

  if (!esCorreo(correo)) return { errorCorreo: t("Revisa el correo.", "Please check your email address."), correo };
  if (!isMercadoPagoConfigured() || !esFolio(folio)) return { error: fallo, correo };

  const r = await consultarReserva(folio);
  if (r === "sin_respuesta" || r === "no_encontrada") return { error: fallo, correo };
  if (r.estado === "confirmada") return { error: t("Tu reserva ya está confirmada: no hay nada que pagar aquí.", "Your booking is already confirmed: there's nothing to pay here."), correo };
  if (!r.pagable) return { error: t("Esta reserva ya no está vigente. Escríbenos por WhatsApp para revisarla.", "This booking is no longer active. Message us on WhatsApp and we'll look into it."), correo };

  const casa = campo("casa");
  const arrival = campo("arrival");
  const departure = campo("departure");
  const estancia = isCasaSlug(casa) && isIsoDate(arrival) && isIsoDate(departure);
  const ruta = estancia
    ? buildConfirmadaUrl({ casa, arrival, departure, personas: Number(campo("personas")) || 0, folio, total: Number(campo("total")) || 0 }, lang)
    : localePath(lang, `/reservar/confirmada?folio=${folio}`);
  const volver = (pago: string) => `${siteOrigin()}${ruta}&pago=${pago}`;

  let url: string;
  try {
    url = await crearOrden({
      folio,
      monto: r.anticipo,
      titulo: t(`Anticipo 50 % · ${r.casa} · folio ${folio}`, `50% deposit · ${r.casa} · reference ${folio}`),
      correo,
      urls: { exito: volver("ok"), pendiente: volver("pendiente"), fallo: volver("fallo") },
    });
  } catch (e) {
    console.error("[mercadopago] no se creó la orden", folio, e instanceof Error ? e.message : e);
    return { error: fallo, correo };
  }
  redirect(url);
}
