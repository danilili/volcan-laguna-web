"use client";

import { useActionState, useEffect, useState } from "react";
import { suscribir, type EstadoNewsletter } from "@/app/newsletter/actions";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { track } from "@/lib/analytics";
import { useI18n } from "@/lib/use-lang";

const INICIAL: EstadoNewsletter = { estado: "inicial" };

/** Email-only signup for news about upcoming retreats (n8n "VL · newsletter"). */
export function FormularioNewsletter({ origen }: { origen: string }) {
  const { lang, t, href } = useI18n();
  const [estado, action, pending] = useActionState(suscribir, INICIAL);
  // Set after mount: the server action rejects forms sent too fast (scripts).
  const [desde, setDesde] = useState("");
  const [pagina, setPagina] = useState("");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser-only values, read once after mount
    setDesde(String(Date.now()));
    setPagina(window.location.pathname);
  }, []);

  useEffect(() => {
    if (estado.estado === "ok") track("newsletter_signup", { origen });
  }, [estado, origen]);

  if (estado.estado === "ok") {
    return (
      <p role="status" className="flex items-start gap-2 rounded-card bg-laguna-100 p-4 text-laguna-900">
        <Icon name="check" size={20} className="mt-0.5 text-selva-600" />
        {estado.mensaje}
      </p>
    );
  }

  return (
    <form action={action} className="space-y-3" noValidate>
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="origen" value={origen} />
      <input type="hidden" name="pagina" value={pagina} />
      <input type="hidden" name="desde" value={desde} />
      {/* Honeypot: hidden from people, filled by bots. */}
      <div aria-hidden="true" className="hidden">
        <label>
          Sitio web <input type="text" name="sitio_web" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <label className="flex-1">
          <span className="sr-only">{t("Tu correo", "Your email")}</span>
          <input
            type="email"
            name="correo"
            required
            autoComplete="email"
            inputMode="email"
            defaultValue={estado.correo}
            placeholder={t("tu@correo.com", "you@email.com")}
            aria-invalid={estado.estado === "error" || undefined}
            className="w-full rounded-pill border border-laguna-900/15 bg-crema-50 px-4 py-3 text-base text-laguna-900 placeholder:text-ink-500 focus:border-laguna-700 focus:outline-none"
          />
        </label>
        <Button type="submit" disabled={pending || !desde}>
          {pending ? t("Enviando…", "Sending…") : t("Suscribirme", "Subscribe")}
        </Button>
      </div>
      {estado.estado === "error" ? (
        <p role="alert" className="text-sm text-red-700">
          {estado.mensaje}
        </p>
      ) : null}
      <p className="text-xs text-ink-500">
        {t("Solo te escribiremos sobre retiros. Puedes darte de baja cuando quieras. ", "We'll only write about retreats. You can unsubscribe anytime. ")}
        <a href={href("/legal/privacidad")} className="underline underline-offset-2">
          {t("Aviso de privacidad", "Privacy notice")}
        </a>
      </p>
    </form>
  );
}
