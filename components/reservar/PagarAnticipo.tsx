"use client";

import { useActionState, useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { pagarAnticipo, type EstadoPagoForm } from "@/app/[lang]/reservar/confirmada/actions";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/cn";
import { useI18n } from "@/lib/use-lang";

type Props = {
  folio: string;
  /** Already formatted: it is only shown, the action reads the amount again. */
  monto: string;
  /** Where Mercado Pago sends the guest back: the stay, as it came in the URL. */
  estancia: { casa: string; arrival: string; departure: string; personas: string; total: string };
};

/** Pays the 50 % deposit in Mercado Pago. The email is the one thing Mercado Pago requires. */
export function PagarAnticipo({ folio, monto, estancia }: Props) {
  const { lang, t } = useI18n();
  const [estado, action, pending] = useActionState<EstadoPagoForm, FormData>(pagarAnticipo, {});
  const enviando = useRef(false);
  useEffect(() => {
    if (!pending) enviando.current = false;
  }, [pending, estado]);
  const id = useId();

  return (
    <form
      action={action}
      onSubmit={(ev) => {
        if (enviando.current) ev.preventDefault();
        enviando.current = true;
      }}
      className="mt-6 rounded-card border border-arena-300 bg-arena-100/60 p-4 sm:p-5"
    >
      <input type="hidden" name="folio" value={folio} />
      <input type="hidden" name="lang" value={lang} />
      {Object.entries(estancia).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <div className="flex items-end justify-between gap-4">
        <h2 className="text-h3">{t("Paga tu anticipo", "Pay your deposit")}</h2>
        <p className="font-display text-2xl leading-none whitespace-nowrap text-laguna-900">
          {monto}
          {lang === "en" ? <span className="ml-1 font-sans text-sm text-ink-500">MXN</span> : null}
        </p>
      </div>
      <p className="mt-2 text-sm text-ink-700">{t("Con tarjeta o saldo, en la página segura de Mercado Pago.", "By card or balance, on Mercado Pago's secure page.")}</p>

      <label htmlFor={id} className="mt-4 block text-sm font-medium text-ink-900">
        {t("Tu correo", "Your email")}
      </label>
      <p className="mt-0.5 text-xs text-ink-500">{t("Mercado Pago lo pide para el pago.", "Mercado Pago requires it for the payment.")}</p>
      <input
        id={id}
        name="correo"
        type="email"
        required
        maxLength={128}
        autoComplete="email"
        defaultValue={estado.correo}
        aria-invalid={estado.errorCorreo ? true : undefined}
        aria-describedby={estado.errorCorreo ? `${id}-error` : undefined}
        className={cn(
          "mt-1.5 block w-full rounded-lg border bg-crema-50 px-3.5 py-3 text-base text-ink-900 outline-none focus:border-laguna-800 focus:ring-2 focus:ring-arena-500/40",
          estado.errorCorreo ? "border-arena-600" : "border-crema-300",
        )}
      />
      {estado.errorCorreo ? (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-arena-700">
          {estado.errorCorreo}
        </p>
      ) : null}
      {estado.error ? (
        <p role="alert" className="mt-3 text-sm text-arena-700">
          {estado.error}
        </p>
      ) : null}

      <Button type="submit" size="lg" fullWidth disabled={pending} aria-busy={pending} className="mt-4">
        {pending ? t("Abriendo Mercado Pago…", "Opening Mercado Pago…") : t("Pagar anticipo", "Pay deposit")}
        {pending ? null : <Icon name="flecha" size={20} />}
      </Button>
      <p className="mt-3 text-xs text-ink-500">{t("¿Prefieres transferir? Escríbenos por WhatsApp y te pasamos los datos.", "Prefer a bank transfer? Message us on WhatsApp and we'll send you the details.")}</p>
    </form>
  );
}

const CADA_MS = 5_000;
const INTENTOS = 12;

/** Mercado Pago's notice can land a few seconds after the guest: ask the server again for a minute. */
export function EsperandoPago({ pendiente }: { pendiente: boolean }) {
  const { t } = useI18n();
  const router = useRouter();
  const [intentos, setIntentos] = useState(0);
  const activo = !pendiente && intentos < INTENTOS;
  useEffect(() => {
    if (!activo) return;
    const id = setTimeout(() => {
      router.refresh();
      setIntentos((n) => n + 1);
    }, CADA_MS);
    return () => clearTimeout(id);
  }, [activo, intentos, router]);

  return (
    <div role="status" className="mt-6 rounded-card border border-arena-300 bg-arena-100/60 p-4 sm:p-5">
      <h2 className="text-h3">{pendiente ? t("Tu pago está en proceso", "Your payment is being processed") : t("Estamos confirmando tu pago", "We're confirming your payment")}</h2>
      <p className="mt-2 text-sm text-ink-700">
        {activo
          ? t("Tarda unos segundos. No cierres esta página ni vuelvas a pagar.", "It takes a few seconds. Please don't close this page or pay again.")
          : t("En cuanto Mercado Pago lo apruebe, tu reserva queda confirmada. No vuelvas a pagar; si tienes dudas, escríbenos con tu folio.", "Your booking is confirmed as soon as Mercado Pago approves it. Please don't pay again; if in doubt, message us with your reference number.")}
      </p>
    </div>
  );
}
