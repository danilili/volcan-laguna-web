"use client";

import { useActionState, useId } from "react";
import Link from "next/link";
import { reservar, type EstadoReserva } from "@/app/[lang]/reservar/confirmar/actions";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import type { CasaSlug } from "@/lib/beds24/client";
import { cn } from "@/lib/cn";
import { formatMXN } from "@/lib/format";
import { useI18n } from "@/lib/use-lang";
import { anticipo } from "@/lib/reserva";
import { whatsappUrl } from "@/lib/site";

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
  /** Prefilled WhatsApp text for the fallback link. */
  mensajeWhatsApp: string;
  /** Signed timestamp from the server (lib/form-token). */
  token: string;
};

const inicial: EstadoReserva = { errores: {} };

export function FormularioReserva({ casa, arrival, departure, personas, total, mensajeWhatsApp, token }: Props) {
  const [estado, action, pending] = useActionState(reservar, inicial);
  const v = estado.valores ?? {};
  const e = estado.errores;
  const id = useId();
  const { lang, t, href } = useI18n();

  return (
    <form action={action} className="space-y-5">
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
      <Campo id={`${id}-telefono`} label={t("Teléfono con WhatsApp", "Phone number (WhatsApp)")} hint={t("Por ahí te contactamos para confirmar.", "We'll message you there to confirm.")} error={e.telefono}>
        <input id={`${id}-telefono`} name="telefono" type="tel" required inputMode="tel" autoComplete="tel" placeholder="33 1234 5678" defaultValue={v.telefono} className={input(e.telefono)} />
      </Campo>
      <Campo id={`${id}-correo`} label={t("Correo", "Email")} hint={t("Opcional.", "Optional.")} error={e.correo}>
        <input id={`${id}-correo`} name="correo" type="email" maxLength={160} autoComplete="email" defaultValue={v.correo} className={input(e.correo)} />
      </Campo>
      <Campo id={`${id}-mensaje`} label={t("¿Algo que debamos saber?", "Anything we should know?")} hint={t("Hora aproximada de llegada, niños, una celebración…", "Approximate arrival time, kids, a celebration…")} error={e.mensaje}>
        <textarea id={`${id}-mensaje`} name="mensaje" rows={3} maxLength={500} defaultValue={v.mensaje} className={cn(input(e.mensaje), "resize-y")} />
      </Campo>

      {e.general ? (
        <div role="alert" className="rounded-card border border-arena-300 bg-arena-100 p-4 text-sm text-arena-700">
          <p>{e.general}</p>
          <a href={whatsappUrl(mensajeWhatsApp)} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1.5 font-medium text-laguna-800 underline-offset-2 hover:underline">
            <Icon name="whatsapp" size={16} /> {t("Abrir WhatsApp", "Open WhatsApp")}
          </a>
        </div>
      ) : null}

      <div className="rounded-card bg-crema-100 p-4 text-sm text-ink-700">
        {lang === "en" ? (
          <p>
            <span className="font-medium text-ink-900">Nothing is charged online.</span> Once we get your request, we hold the dates and message you on WhatsApp about the 50% deposit ({formatMXN(anticipo(total))} MXN). Your booking is confirmed once the deposit is paid.
          </p>
        ) : (
          <p>
            <span className="font-medium text-ink-900">No se cobra nada en línea.</span> Al recibir tu solicitud apartamos las fechas y te escribimos por WhatsApp para el anticipo del 50 % ({formatMXN(anticipo(total))}). Con el anticipo tu reserva queda confirmada.
          </p>
        )}
      </div>

      <Button type="submit" disabled={pending} fullWidth size="lg" aria-busy={pending}>
        {pending ? t("Enviando tu solicitud…", "Sending your request…") : t("Enviar solicitud de reserva", "Send booking request")}
        {pending ? null : <Icon name="flecha" size={20} />}
      </Button>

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
