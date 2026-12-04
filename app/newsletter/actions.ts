"use server";

import { isLang, makeT, type Lang } from "@/lib/i18n";
import { suscribirNewsletter } from "@/lib/n8n";

export type EstadoNewsletter = { estado: "inicial" | "ok" | "error"; mensaje?: string; correo?: string };

const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
/** Faster than this after the form appeared is a script, not a person typing an address. */
const MIN_MS = 2_000;

function texto(v: FormDataEntryValue | null, max: number): string {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

/** Newsletter form at the end of the retreat pages → n8n "VL · newsletter". */
export async function suscribir(_prev: EstadoNewsletter, fd: FormData): Promise<EstadoNewsletter> {
  const langField = fd.get("lang");
  const lang: Lang = isLang(langField) ? langField : "es";
  const t = makeT(lang);
  const correo = texto(fd.get("correo"), 160).toLowerCase();
  const desde = Number(texto(fd.get("desde"), 20));
  const trampa = texto(fd.get("sitio_web"), 200);

  if (!CORREO.test(correo)) return { estado: "error", correo, mensaje: t("Revisa tu correo: parece incompleto.", "Please check your email address.") };
  if (trampa || !desde || Date.now() - desde < MIN_MS) {
    console.warn("[newsletter] rechazada", trampa ? "trampa" : "rapida");
    return { estado: "error", correo, mensaje: t("No pudimos registrarte. Inténtalo de nuevo en un momento.", "We couldn't sign you up. Please try again in a moment.") };
  }

  const r = await suscribirNewsletter({
    correo,
    idioma: lang,
    origen: texto(fd.get("origen"), 80) || "sitio",
    pagina: texto(fd.get("pagina"), 200),
  });
  if (!r.ok) {
    return {
      estado: "error",
      correo,
      mensaje: t("No pudimos registrarte ahora. Inténtalo más tarde o escríbenos por WhatsApp.", "We couldn't sign you up right now. Please try later or message us on WhatsApp."),
    };
  }
  return {
    estado: "ok",
    mensaje: r.nuevo
      ? t("¡Listo! Te escribiremos cuando haya nuevos retiros.", "You're in! We'll write when there are new retreats.")
      : t("Ya estabas en la lista. Te escribiremos cuando haya nuevos retiros.", "You were already on the list. We'll write when there are new retreats."),
  };
}
