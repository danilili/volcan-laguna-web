"use server";

import { addDays, dayOfWeek, fetchCalendarios, hoyISO, isBeds24Configured, isIsoDate } from "@/lib/beds24/client";
import { revisarTokenFormulario } from "@/lib/form-token";
import { isLang, makeT, type Lang, type T } from "@/lib/i18n";
import { enviarCotizacionRetiro } from "@/lib/n8n";
import { parseHuesped, type ErroresHuesped } from "@/lib/reserva";
import { ANTICIPACION_DIAS, CASAS_RETIRO, EXPERIENCIAS, MAXIMO_RETIRO, PAQUETES, estimado, getPaquete, nombreFinDeSemana, paqueteLibre, textosPaquete, type Paquete } from "@/lib/retiro";

export type ValoresRetiro = {
  nombre?: string;
  telefono?: string;
  correo?: string;
  mensaje?: string;
  tipo?: string;
  paquete?: string;
  participantes?: string;
  fechas?: string;
  /** Friday of the chosen weekend (YYYY-MM-DD), from the Beds24 picker. */
  fin?: string;
  diasExtra?: string;
  experiencias?: string[];
};

export type EstadoRetiro = {
  enviado?: boolean;
  errores: ErroresHuesped & { participantes?: string; fechas?: string; general?: string };
  valores?: ValoresRetiro;
};

const whatsapp = (t: T) => t("Escríbenos por WhatsApp y te mandamos la propuesta.", "Message us on WhatsApp and we'll send you the proposal.");

/** parseHuesped (lib/reserva) answers in Spanish; English visitors get these instead. */
const ERRORES_HUESPED_EN: ErroresHuesped = {
  nombre: "Please enter your full name.",
  telefono: "Please enter a WhatsApp phone number (10 digits, or with your country code).",
  correo: "Please check your email address.",
};

function traducirErrores(errores: ErroresHuesped, lang: Lang): ErroresHuesped {
  if (lang === "es") return errores;
  const out: ErroresHuesped = {};
  for (const k of Object.keys(errores) as (keyof ErroresHuesped)[]) out[k] = ERRORES_HUESPED_EN[k] ?? errores[k];
  return out;
}

/**
 * Re-checks the chosen weekend against Beds24 with no cache: the page may be
 * hours old. Returns an error message, or null when it is still free.
 */
async function revisarFin(fin: string, paquete: Paquete | null, lang: Lang): Promise<string | null> {
  const t = makeT(lang);
  if (!isIsoDate(fin) || dayOfWeek(fin) !== 5 || fin < addDays(hoyISO(), ANTICIPACION_DIAS)) return t("Elige un fin de semana de la lista.", "Please pick a weekend from the list.");
  if (!isBeds24Configured()) return null;
  try {
    const cal = await fetchCalendarios(CASAS_RETIRO, fin, addDays(fin, 2));
    const libre = paquete ? paqueteLibre(paquete, fin, cal) : PAQUETES.some((x) => paqueteLibre(x, fin, cal));
    if (libre) return null;
    const nombre = paquete ? textosPaquete(paquete, lang).nombre : "";
    return t(
      `Ese fin de semana se acaba de ocupar${paquete ? ` para la ${nombre}` : ""}. Recarga la página y elige otro.`,
      `That weekend was just booked${paquete ? ` for the ${nombre}` : ""}. Please reload the page and pick another one.`,
    );
  } catch (e) {
    // Beds24 down: let the request through; Bea confirms dates by hand anyway.
    console.error("[retiro] revisar fin de semana", e instanceof Error ? e.message : e);
    return null;
  }
}

function texto(v: FormDataEntryValue | null, max: number): string {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

export async function cotizarRetiro(_prev: EstadoRetiro, fd: FormData): Promise<EstadoRetiro> {
  const langField = fd.get("lang");
  const lang: Lang = isLang(langField) ? langField : "es";
  const t = makeT(lang);
  const trampa = texto(fd.get("sitio_web"), 200);
  const token = revisarTokenFormulario(fd.get("token"));
  if (trampa || token === "invalido") {
    console.warn("[retiro] rechazada", trampa ? "trampa" : "token");
    return { errores: { general: t(`No pudimos enviar tu solicitud. Recarga la página. ${whatsapp(t)}`, `We couldn't send your request. Please reload the page. ${whatsapp(t)}`) } };
  }

  const { huesped, errores } = parseHuesped(fd);
  const ids = new Set<string>(EXPERIENCIAS.map((x) => x.id));
  const valores: ValoresRetiro = {
    ...huesped,
    tipo: texto(fd.get("tipo"), 120),
    paquete: texto(fd.get("paquete"), 20),
    participantes: texto(fd.get("participantes"), 4),
    fechas: texto(fd.get("fechas"), 160),
    fin: texto(fd.get("fin"), 10),
    diasExtra: texto(fd.get("diasExtra"), 2),
    experiencias: fd.getAll("experiencias").filter((x): x is string => typeof x === "string" && ids.has(x)),
  };
  if (token === "rapido") return { errores: { general: t("Revisa tus datos y vuelve a enviar la solicitud.", "Please check your details and send the request again.") }, valores };
  if (token === "viejo") return { errores: { general: t("Esta página lleva mucho tiempo abierta. Recárgala y vuelve a enviar.", "This page has been open for a long time. Please reload it and send again.") }, valores };

  const participantes = Number(valores.participantes);
  const err: EstadoRetiro["errores"] = { ...traducirErrores(errores, lang) };
  if (!Number.isInteger(participantes) || participantes < 1) err.participantes = t("Escribe cuántas personas esperas.", "Please tell us how many people you expect.");
  else if (participantes > MAXIMO_RETIRO)
    err.participantes = t(
      `Recibimos hasta ${MAXIMO_RETIRO} personas en total. Escríbenos y vemos opciones.`,
      `We host up to ${MAXIMO_RETIRO} people in total. Message us and we'll look at options.`,
    );
  const paquete = getPaquete(valores.paquete);
  if (valores.fin) {
    const problema = await revisarFin(valores.fin, paquete, lang);
    if (problema) err.fechas = problema;
  } else if ((valores.fechas ?? "").length < 3)
    err.fechas = t("Elige un fin de semana libre o cuéntanos qué fechas tienes en mente.", "Pick an open weekend or tell us which dates you have in mind.");
  if (Object.keys(err).length) return { errores: err, valores };

  const diasExtra = Math.min(5, Math.max(0, Number(valores.diasExtra) || 0));
  const r = await enviarCotizacionRetiro({
    nombre: huesped.nombre,
    telefono: huesped.telefono,
    correo: huesped.correo,
    mensaje: huesped.mensaje,
    tipo: valores.tipo ?? "",
    paquete: paquete?.id ?? "por-definir",
    participantes,
    fechas: [valores.fin ? `${nombreFinDeSemana(valores.fin)} (libre en el calendario)` : "", valores.fechas ?? ""].filter(Boolean).join(" · "),
    diasExtra,
    experiencias: valores.experiencias ?? [],
    estimado: paquete && participantes <= paquete.maximo ? estimado(paquete, participantes, diasExtra) : null,
  });
  if (!r.ok) return { errores: { general: t(`No pudimos enviar tu solicitud en este momento. ${whatsapp(t)}`, `We couldn't send your request right now. ${whatsapp(t)}`) }, valores };
  return { enviado: true, errores: {} };
}
