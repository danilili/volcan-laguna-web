"use server";

import { addDays, dayOfWeek, fetchCalendarios, hoyISO, isBeds24Configured, isIsoDate } from "@/lib/beds24/client";
import { revisarTokenFormulario } from "@/lib/form-token";
import { enviarCotizacionRetiro } from "@/lib/n8n";
import { parseHuesped, type ErroresHuesped } from "@/lib/reserva";
import { ANTICIPACION_DIAS, CASAS_RETIRO, EXPERIENCIAS, MAXIMO_RETIRO, PAQUETES, estimado, getPaquete, nombreFinDeSemana, paqueteLibre, type Paquete } from "@/lib/retiro";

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

const WHATSAPP = "Escríbenos por WhatsApp y te mandamos la propuesta.";

/**
 * Re-checks the chosen weekend against Beds24 with no cache: the page may be
 * hours old. Returns an error message, or null when it is still free.
 */
async function revisarFin(fin: string, paquete: Paquete | null): Promise<string | null> {
  if (!isIsoDate(fin) || dayOfWeek(fin) !== 5 || fin < addDays(hoyISO(), ANTICIPACION_DIAS)) return "Elige un fin de semana de la lista.";
  if (!isBeds24Configured()) return null;
  try {
    const cal = await fetchCalendarios(CASAS_RETIRO, fin, addDays(fin, 2));
    const libre = paquete ? paqueteLibre(paquete, fin, cal) : PAQUETES.some((x) => paqueteLibre(x, fin, cal));
    return libre ? null : `Ese fin de semana se acaba de ocupar${paquete ? ` para la ${paquete.nombre}` : ""}. Recarga la página y elige otro.`;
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
  const trampa = texto(fd.get("sitio_web"), 200);
  const token = revisarTokenFormulario(fd.get("token"));
  if (trampa || token === "invalido") {
    console.warn("[retiro] rechazada", trampa ? "trampa" : "token");
    return { errores: { general: `No pudimos enviar tu solicitud. Recarga la página. ${WHATSAPP}` } };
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
  if (token === "rapido") return { errores: { general: "Revisa tus datos y vuelve a enviar la solicitud." }, valores };
  if (token === "viejo") return { errores: { general: "Esta página lleva mucho tiempo abierta. Recárgala y vuelve a enviar." }, valores };

  const participantes = Number(valores.participantes);
  const err: EstadoRetiro["errores"] = { ...errores };
  if (!Number.isInteger(participantes) || participantes < 1) err.participantes = "Escribe cuántas personas esperas.";
  else if (participantes > MAXIMO_RETIRO) err.participantes = `Recibimos hasta ${MAXIMO_RETIRO} personas en total. Escríbenos y vemos opciones.`;
  const paquete = getPaquete(valores.paquete);
  if (valores.fin) {
    const problema = await revisarFin(valores.fin, paquete);
    if (problema) err.fechas = problema;
  } else if ((valores.fechas ?? "").length < 3) err.fechas = "Elige un fin de semana libre o cuéntanos qué fechas tienes en mente.";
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
  if (!r.ok) return { errores: { general: `No pudimos enviar tu solicitud en este momento. ${WHATSAPP}` }, valores };
  return { enviado: true, errores: {} };
}
