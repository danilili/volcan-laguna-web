"use client";

import { useActionState, useEffect, useId, useRef } from "react";
import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { reservar, type EstadoReserva } from "@/app/[lang]/reservar/confirmar/actions";
import { ReglasCancelacion } from "@/components/reservar/ReglasCancelacion";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import type { CasaSlug } from "@/lib/beds24/client";
import { cn } from "@/lib/cn";
import type { T } from "@/lib/i18n";
import { useI18n } from "@/lib/use-lang";
import { site, whatsappUrl } from "@/lib/site";

/**
 * Guest details for the booking. Submits to the `reservar` server action,
 * which re-quotes Beds24 and sends the request to n8n; on success the action
 * redirects, so this component only ever renders the form and its errors.
 */

type Props = {
  casa: CasaSlug;
  arrival: string;
  departure: string;
  personas: number;
  /** Total the visitor saw; the action re-checks it against Beds24. */
  total: number;
  /** Prefilled WhatsApp text with the stay and the total. */
  mensajeWhatsApp: string;
  /** Refund rule for these dates, in one line. */
  condicionCancelacion: string;
  /** Signed timestamp from the server (lib/form-token). */
  token: string;
  /** The deposit can be paid with Mercado Pago once the request is in. */
  pagoEnLinea: boolean;
};

const inicial: EstadoReserva = { errores: {} };

export function FormularioReserva({ casa, arrival, departure, personas, total, mensajeWhatsApp, condicionCancelacion, token, pagoEnLinea }: Props) {
  const { lang, t, href } = useI18n();
  const [estado, action, pending] = useActionState(async (prev: EstadoReserva, fd: FormData): Promise<EstadoReserva> => {
    try {
      return await reservar(prev, fd);
    } catch (err) {
      unstable_rethrow(err); // the redirect to /reservar/confirmada
      // The connection dropped: keep what they typed and leave WhatsApp at hand.
      const campo = (k: string) => String(fd.get(k) ?? "");
      return {
        errores: {
          general: t(
            "Se cortó la conexión y no sabemos si llegó tu solicitud. Antes de volver a enviarla, escríbenos por WhatsApp.",
            "The connection dropped and we can't tell whether your request arrived. Before sending it again, message us on WhatsApp.",
          ),
        },
        valores: { nombre: campo("nombre"), telefono: campo("telefono"), correo: campo("correo"), mensaje: campo("mensaje") },
      };
    }
  }, inicial);
  // `disabled` arrives one render late: this stops a second submit in the same instant.
  const enviando = useRef(false);
  useEffect(() => {
    if (!pending) enviando.current = false;
  }, [pending, estado]);
  const v = estado.valores ?? {};
  const e = estado.errores;
  const id = useId();
  const otrasFechas = href(`/reservar?${new URLSearchParams({ casa, arrival, departure, personas: String(personas) })}`);

  return (
    <form
      action={action}
      onSubmit={(ev) => {
        if (enviando.current) ev.preventDefault();
        enviando.current = true;
      }}
      className="space-y-5"
    >
      <input type="hidden" name="casa" value={casa} />
      <input type="hidden" name="arrival" value={arrival} />
      <input type="hidden" name="departure" value={departure} />
      <input type="hidden" name="personas" value={personas} />
      <input type="hidden" name="total" value={Math.round(total)} />
      <input type="hidden" name="token" value={token} />
      <input type="hidden" name="lang" value={lang} />
      {/* Trap for bots: people never see this field, so it must arrive empty. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          {t("Sitio web", "Website")}
          <input type="text" name="sitio_web" tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>

      <Campo id={`${id}-nombre`} label={t("Nombre completo", "Full name")} error={e.nombre}>
        <input id={`${id}-nombre`} name="nombre" type="text" required minLength={3} maxLength={120} autoComplete="name" defaultValue={v.nombre} className={input(e.nombre)} />
      </Campo>
      <Campo id={`${id}-telefono`} label={t("Teléfono con WhatsApp", "Phone number (WhatsApp)")} hint={t("Por ahí te contactamos. Si es de otro país, incluye la clave.", "We'll message you there. Include your country code, like +1.")} error={e.telefono}>
        <input id={`${id}-telefono`} name="telefono" type="tel" required inputMode="tel" autoComplete="tel" placeholder={t("33 1234 5678", "+1 415 555 0123")} defaultValue={v.telefono} className={input(e.telefono)} />
      </Campo>
      <Campo id={`${id}-correo`} label={t("Correo", "Email")} hint={t("Opcional.", "Optional.")} error={e.correo}>
        <input id={`${id}-correo`} name="correo" type="email" maxLength={160} autoComplete="email" defaultValue={v.correo} className={input(e.correo)} />
      </Campo>
      <Campo id={`${id}-mensaje`} label={t("¿Algo que debamos saber?", "Anything we should know?")} hint={t("Hora aproximada de llegada, niños, una celebración…", "Approximate arrival time, kids, a celebration…")} error={e.mensaje}>
        <textarea id={`${id}-mensaje`} name="mensaje" rows={3} maxLength={500} defaultValue={v.mensaje} className={cn(input(e.mensaje), "resize-y")} />
      </Campo>

      <div className="rounded-card bg-crema-50 p-4 text-sm text-ink-700 shadow-card">
        <p className="font-medium text-laguna-900">{t("Qué sigue", "What happens next")}</p>
        <ol className="mt-2 list-decimal space-y-1 pl-5 marker:font-medium marker:text-arena-600">
          <li>{t("Envías tu solicitud y apartamos las fechas.", "You send your request and we hold the dates.")}</li>
          <li>
            {pagoEnLinea
              ? t("Pagas el anticipo del 50\u00a0% en línea o por transferencia.", "You pay the 50% deposit online or by bank transfer.")
              : t("Te escribimos por WhatsApp para el anticipo del 50\u00a0%.", "We message you on WhatsApp about the 50% deposit.")}
            {site.whatsappReply ? ` ${site.whatsappReply[lang]}` : null}
          </li>
          <li>{t("Con el anticipo, tu reserva queda confirmada.", "Once the deposit is paid, your booking is confirmed.")}</li>
        </ol>
        <p className="mt-3 border-t border-crema-200 pt-3 text-ink-900">
          {site.google.rating} · {site.google.reviews} {t("reseñas en Google", "Google reviews")}
        </p>
      </div>

      <details className="group rounded-card border border-crema-300 bg-crema-50 p-4 text-sm">
        <summary className="flex cursor-pointer list-none items-start justify-between gap-3 [&::-webkit-details-marker]:hidden">
          <span>
            <span className="block font-medium text-ink-900">{condicionCancelacion}</span>
            <span className="mt-1 block text-laguna-800 underline underline-offset-2">{t("Ver política de cancelación", "See cancellation policy")}</span>
          </span>
          <Icon name="chevron" size={18} className="mt-0.5 shrink-0 text-ink-500 transition-transform group-open:rotate-180" />
        </summary>
        <ReglasCancelacion lang={lang} className="mt-3 border-t border-crema-200 pt-3" />
      </details>

      {e.general ? (
        <div role="alert" className="rounded-card border border-arena-300 bg-arena-100 p-4 text-sm text-arena-700">
          <p>{e.general}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {estado.ocupado ? (
              <Button href={otrasFechas} prefetch={false} size="sm">
                <Icon name="calendario" size={18} /> {t("Buscar otras fechas", "Find other dates")}
              </Button>
            ) : null}
            <PorWhatsApp mensaje={mensajeWhatsApp} t={t} size="sm" />
          </div>
        </div>
      ) : null}

      <div className="space-y-3">
        <Button type="submit" disabled={pending} fullWidth size="lg" aria-busy={pending}>
          {pending ? t("Enviando tu solicitud…", "Sending your request…") : t("Enviar solicitud de reserva", "Send booking request")}
          {pending ? null : <Icon name="flecha" size={20} />}
        </Button>
        {e.general ? null : <PorWhatsApp mensaje={mensajeWhatsApp} t={t} size="md" />}
      </div>

      <p className="text-xs text-ink-500">
        {t("Al enviar aceptas las", "By sending, you agree to the")}{" "}
        <Link href={href("/legal/terminos")} className="underline underline-offset-2">
          {t("políticas de la casa", "house policies")}
        </Link>{" "}
        {t("y el", "and the")}{" "}
        <Link href={href("/legal/privacidad")} className="underline underline-offset-2">
          {t("aviso de privacidad", "privacy notice")}
        </Link>
        .
      </p>
    </form>
  );
}

/** Same number as the rest of the site; the message never goes to Analytics, only where it was clicked. */
function PorWhatsApp({ mensaje, t, size }: { mensaje: string; t: T; size: "sm" | "md" }) {
  return (
    <Button href={whatsappUrl(mensaje)} variant="secondary" size={size} fullWidth={size === "md"} data-ubicacion="confirmar">
      <Icon name="whatsapp" size={size === "md" ? 20 : 18} /> {t("Prefiero reservar por WhatsApp", "I'd rather book on WhatsApp")}
    </Button>
  );
}

function input(error?: string): string {
  return cn(
    "block w-full rounded-lg border bg-crema-50 px-3.5 py-3 text-base text-ink-900 outline-none placeholder:text-ink-300 focus:border-laguna-800 focus:ring-2 focus:ring-arena-500/40",
    error ? "border-arena-600" : "border-crema-300",
  );
}

function Campo({ id, label, hint, error, children }: { id: string; label: string; hint?: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-ink-900">
        {label}
      </label>
      {hint ? <p className="mt-0.5 text-xs text-ink-500">{hint}</p> : null}
      <div className="mt-1.5">{children}</div>
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-arena-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}
