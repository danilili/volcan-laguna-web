"use client";

import { startTransition, useActionState, useEffect, useId, useState } from "react";
import Link from "next/link";
import { cotizarRetiro, type EstadoRetiro } from "@/app/[lang]/organiza-tu-retiro/actions";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { track } from "@/lib/analytics";
import { cn } from "@/lib/cn";
import { formatMXN, plural } from "@/lib/format";
import { EXPERIENCIAS, MAXIMO_RETIRO, PAQUETES, estimado, getPaquete, nombreFinDeSemana, textosExperiencia, textosPaquete, type FinDeSemana, type Paquete } from "@/lib/retiro";
import { whatsappUrl } from "@/lib/site";
import { useI18n } from "@/lib/use-lang";

/**
 * Retreat quote request. Submits to `cotizarRetiro`, which sends it to n8n
 * ("VL · cotizacion-retiro": WhatsApp to Bea). Nothing is booked or charged;
 * the estimate is only the package price × participants from the proposal.
 */

const inicial: EstadoRetiro = { errores: {} };

/** `fines` = weekends from Beds24 with the packages that fit each; null when Beds24 did not answer (free-text dates instead). */
export function FormularioRetiro({ token, fines }: { token: string; fines: FinDeSemana[] | null }) {
  const { lang, t, href } = useI18n();
  const [estado, action, pending] = useActionState(cotizarRetiro, inicial);
  const v = estado.valores ?? {};
  const e = estado.errores;
  const id = useId();
  const [paquete, setPaquete] = useState(v.paquete ?? "");
  const [participantes, setParticipantes] = useState(v.participantes ?? "");
  const [diasExtra, setDiasExtra] = useState(v.diasExtra ?? "0");
  const [fin, setFin] = useState(v.fin ?? "");

  /** Package change: drop a chosen weekend that the new package cannot take. */
  function elegirPaquete(id: string) {
    setPaquete(id);
    const f = fines?.find((x) => x.viernes === fin);
    if (f && !librePara(f, getPaquete(id))) setFin("");
  }

  const p = getPaquete(paquete);
  const n = Number(participantes);
  const total = p && Number.isInteger(n) && n > 0 && n <= p.maximo ? estimado(p, n, Number(diasExtra) || 0) : null;

  // Analytics: an estimate counts once the numbers stop changing for a moment.
  useEffect(() => {
    if (total === null || !p) return;
    const id = setTimeout(() => track("quote_estimate", { paquete: p.id, participantes: n, dias_extra: Number(diasExtra) || 0, value: total, currency: "MXN" }), 1200);
    return () => clearTimeout(id);
  }, [total, p, n, diasExtra]);

  useEffect(() => {
    if (estado.enviado) track("quote_submit", { paquete: paquete || "sin_definir", participantes: Number(participantes) || undefined, value: total ?? undefined, currency: "MXN", idioma: lang });
    // Only when the request goes through.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [estado.enviado]);

  if (estado.enviado) {
    return (
      <div role="status" className="rounded-card bg-crema-50 p-6 text-center shadow-card">
        <Icon name="check" size={32} className="mx-auto text-selva-600" />
        <h3 className="mt-3 font-display text-2xl text-laguna-900">{t("¡Recibimos tu solicitud!", "We got your request!")}</h3>
        <p className="mt-2 text-ink-700">
          {t(
            "Te escribimos por WhatsApp para platicar tu retiro, revisar fechas y mandarte la propuesta.",
            "We'll reach out on WhatsApp to talk about your retreat, go over dates and send you the proposal.",
          )}
        </p>
      </div>
    );
  }

  const nombreP = p ? textosPaquete(p, lang).nombre : "";

  return (
    <form
      className="space-y-5"
      onSubmit={(ev) => {
        // Dispatch by hand: a plain `action` prop resets the form after each try and drops the chosen package and weekend.
        ev.preventDefault();
        const datos = new FormData(ev.currentTarget);
        startTransition(() => action(datos));
      }}
    >
      <input type="hidden" name="token" value={token} />
      <input type="hidden" name="lang" value={lang} />
      {/* Trap for bots: people never see this field, so it must arrive empty. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          {t("Sitio web", "Website")}
          <input type="text" name="sitio_web" tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Campo id={`${id}-nombre`} label={t("Nombre completo", "Full name")} error={e.nombre}>
          <input id={`${id}-nombre`} name="nombre" type="text" required minLength={3} maxLength={120} autoComplete="name" defaultValue={v.nombre} className={input(e.nombre)} />
        </Campo>
        <Campo id={`${id}-telefono`} label={t("Teléfono con WhatsApp", "Phone number (WhatsApp)")} error={e.telefono}>
          <input id={`${id}-telefono`} name="telefono" type="tel" required inputMode="tel" autoComplete="tel" placeholder={t("33 1234 5678", "+1 555 123 4567")} defaultValue={v.telefono} className={input(e.telefono)} />
        </Campo>
        <Campo id={`${id}-correo`} label={t("Correo", "Email")} hint={t("Opcional.", "Optional.")} error={e.correo}>
          <input id={`${id}-correo`} name="correo" type="email" maxLength={160} autoComplete="email" defaultValue={v.correo} className={input(e.correo)} />
        </Campo>
        <Campo id={`${id}-tipo`} label={t("¿Qué tipo de retiro?", "What kind of retreat?")} hint={t("Yoga, meditación, sound healing, equipo de trabajo…", "Yoga, meditation, sound healing, a team offsite…")}>
          <input id={`${id}-tipo`} name="tipo" type="text" maxLength={120} defaultValue={v.tipo} className={input()} />
        </Campo>
      </div>

      <fieldset>
        <legend className="text-sm font-medium text-ink-900">{t("Paquete", "Package")}</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {PAQUETES.map((x) => {
            const tx = textosPaquete(x, lang);
            return (
              <Opcion key={x.id} name="paquete" value={x.id} checked={paquete === x.id} onChange={elegirPaquete}>
                <span className="font-medium text-ink-900">{tx.nombre}</span>
                <span className="block text-xs text-ink-500">
                  {t(
                    `${tx.casas} · ${formatMXN(x.precio)} por participante · de ${x.minimo} a ${x.maximo} personas`,
                    `${tx.casas} · ${formatMXN(x.precio)} MXN per participant · ${x.minimo} to ${x.maximo} people`,
                  )}
                </span>
              </Opcion>
            );
          })}
          <Opcion name="paquete" value="" checked={paquete === ""} onChange={elegirPaquete}>
            <span className="font-medium text-ink-900">{t("Aún no sé", "Not sure yet")}</span>
            <span className="block text-xs text-ink-500">{t("Te ayudamos a elegir según tu grupo.", "We'll help you choose based on your group.")}</span>
          </Opcion>
        </div>
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-2">
        <Campo id={`${id}-participantes`} label={t("Participantes esperados", "Expected participants")} hint={t(`Hasta ${MAXIMO_RETIRO} personas en total.`, `Up to ${MAXIMO_RETIRO} people in total.`)} error={e.participantes}>
          <input id={`${id}-participantes`} name="participantes" type="number" required min={1} max={MAXIMO_RETIRO} inputMode="numeric" value={participantes} onChange={(ev) => setParticipantes(ev.target.value)} className={input(e.participantes)} />
        </Campo>
        {fines ? null : (
          <Campo id={`${id}-fechas`} label={t("Fechas tentativas", "Tentative dates")} hint={t("Un fin de semana, un mes o varias opciones.", "A weekend, a month or a few options.")} error={e.fechas}>
            <input id={`${id}-fechas`} name="fechas" type="text" required maxLength={160} placeholder={t("Ej. 12 al 14 de marzo de 2027", "E.g. March 12–14, 2027")} defaultValue={v.fechas} className={input(e.fechas)} />
          </Campo>
        )}
        <Campo id={`${id}-dias`} label={t("Noches extra", "Extra nights")} hint={t("El paquete es de 3 días y 2 noches.", "Packages are 3 days and 2 nights.")}>
          <select id={`${id}-dias`} name="diasExtra" value={diasExtra} onChange={(ev) => setDiasExtra(ev.target.value)} className={input()}>
            <option value="0">{t("Ninguna", "None")}</option>
            <option value="1">{t("1 noche extra", "1 extra night")}</option>
            <option value="2">{t("2 noches extra", "2 extra nights")}</option>
          </select>
        </Campo>
      </div>

      {fines ? (
        <>
          <SelectorFin fines={fines} paquete={p} fin={fin} onChange={setFin} error={e.fechas} />
          <Campo id={`${id}-fechas`} label={t("¿Otras fechas o flexibilidad?", "Other dates or flexibility?")}
            hint={t("Opcional: si buscas otro mes, entre semana o tienes varias opciones.", "Optional: if you're looking at another month, weekdays, or have a few options.")}>
            <input id={`${id}-fechas`} name="fechas" type="text" maxLength={160} defaultValue={v.fechas} className={input()} />
          </Campo>
        </>
      ) : null}

      <fieldset>
        <legend className="text-sm font-medium text-ink-900">{t("Experiencias adicionales", "Add-on experiences")}</legend>
        <p className="mt-0.5 text-xs text-ink-500">{t("Opcional; se cotizan aparte.", "Optional; quoted separately.")}</p>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {EXPERIENCIAS.map((x) => (
            <label key={x.id} className="flex cursor-pointer items-start gap-3 rounded-lg border border-crema-300 bg-crema-50 p-3 text-sm has-[:checked]:border-laguna-800">
              <input type="checkbox" name="experiencias" value={x.id} defaultChecked={v.experiencias?.includes(x.id)} className="mt-0.5 accent-laguna-800" />
              <span>
                <span className="font-medium text-ink-900">{textosExperiencia(x, lang).nombre}</span>
                <span className="block text-xs text-ink-500">{textosExperiencia(x, lang).detalle}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <Campo id={`${id}-mensaje`} label={t("Cuéntanos de tu retiro", "Tell us about your retreat")}
        hint={t("Actividades, necesidades de espacio, alimentación especial…", "Activities, space needs, special diets…")} error={e.mensaje}>
        <textarea id={`${id}-mensaje`} name="mensaje" rows={4} maxLength={500} defaultValue={v.mensaje} className={cn(input(e.mensaje), "resize-y")} />
      </Campo>

      {p ? (
        <div className="rounded-card bg-crema-100 p-4 text-sm text-ink-700" aria-live="polite">
          {total !== null ? (
            <p>
              <span className="font-medium text-ink-900">{t(`Estimado: ${formatMXN(total)}`, `Estimate: ${formatMXN(total)} MXN`)}</span> ({nombreP}
              {n < p.minimo ? t(`, mínimo ${p.minimo} participantes`, `, ${p.minimo}-participant minimum`) : `, ${plural(n, t("participante", "participant"), t("participantes", "participants"), lang)}`}
              {Number(diasExtra) > 0 ? ` + ${plural(Number(diasExtra), t("noche extra", "extra night"), t("noches extra", "extra nights"), lang)}` : ""}).{" "}
              {t("Sin experiencias adicionales.", "Add-on experiences not included.")}
            </p>
          ) : Number.isInteger(n) && n > p.maximo ? null : (
            <p>{t("Escribe cuántos participantes esperas para ver un estimado.", "Enter how many participants you expect to see an estimate.")}</p>
          )}
          {Number.isInteger(n) && n > p.maximo ? (
            <p className="mt-1 text-arena-700">{t(`${nombreP} recibe hasta ${p.maximo} personas en total.`, `The ${nombreP} hosts up to ${p.maximo} people in total.`)}</p>
          ) : null}
          <p className="mt-1 text-xs text-ink-500">{t("Es una referencia: la propuesta final la confirmamos contigo.", "This is just a reference: we'll confirm the final proposal with you.")}</p>
        </div>
      ) : null}

      {e.general ? (
        <div role="alert" className="rounded-card border border-arena-300 bg-arena-100 p-4 text-sm text-arena-700">
          <p>{e.general}</p>
          <a href={whatsappUrl(t("Hola, quiero cotizar un retiro en Volcán Laguna.", "Hi, I'd like a quote for a retreat at Volcán Laguna."))} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1.5 font-medium text-laguna-800 underline-offset-2 hover:underline">
            <Icon name="whatsapp" size={16} /> {t("Abrir WhatsApp", "Open WhatsApp")}
          </a>
        </div>
      ) : null}

      <Button type="submit" disabled={pending} fullWidth size="lg" aria-busy={pending}>
        {pending ? t("Enviando…", "Sending…") : t("Solicitar propuesta", "Request a proposal")}
        {pending ? null : <Icon name="flecha" size={20} />}
      </Button>

      <p className="text-xs text-ink-500">
        {t("No se aparta ninguna fecha ni se cobra nada al enviar. Al enviar aceptas el", "Sending this doesn't hold any dates or charge anything. By sending it you accept our")}{" "}
        <Link href={href("/legal/privacidad")} className="underline underline-offset-2">
          {t("aviso de privacidad", "privacy notice")}
        </Link>
        .
      </p>
    </form>
  );
}

function librePara(f: FinDeSemana, p: Paquete | null): boolean {
  return p ? f.libre[p.id] : PAQUETES.some((x) => f.libre[x.id]);
}

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const MESES_INICIALES = 6;

/**
 * Weekend picker (Fri–Sun) fed by Beds24: a weekend is selectable only when
 * every house of the chosen package is free Friday, Saturday and the Sunday
 * night kept free after a departure. With no package yet, any package will do.
 */
function SelectorFin({ fines, paquete, fin, onChange, error }: { fines: FinDeSemana[]; paquete: Paquete | null; fin: string; onChange: (v: string) => void; error?: string }) {
  const { lang, t } = useI18n();
  const [todos, setTodos] = useState(false);
  const meses = [...new Set(fines.map((f) => f.viernes.slice(0, 7)))];
  const visibles = todos ? meses : meses.slice(0, MESES_INICIALES);
  const elegido = fines.find((f) => f.viernes === fin);
  const libres = elegido ? PAQUETES.filter((x) => elegido.libre[x.id]) : [];
  const ninguno = !fines.some((f) => librePara(f, paquete));
  const nombreP = paquete ? textosPaquete(paquete, lang).nombre : "";

  return (
    <fieldset>
      <legend className="text-sm font-medium text-ink-900">{t("Fin de semana del retiro", "Retreat weekend")}</legend>
      <p className="mt-0.5 text-xs text-ink-500">
        {t(
          `De viernes a domingo. Solo puedes elegir los que tenemos libres${paquete ? ` para la ${nombreP}` : ""}, según nuestro calendario.`,
          `Friday to Sunday. You can only pick weekends that are open${paquete ? ` for the ${nombreP}` : ""} on our calendar.`,
        )}
      </p>
      <input type="hidden" name="fin" value={fin} />
      <div className="mt-3 space-y-4">
        {visibles.map((ym) => (
          <div key={ym}>
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-arena-600">
              {(lang === "en" ? MONTHS : MESES)[Number(ym.slice(5)) - 1]} {ym.slice(0, 4)}
            </p>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {fines
                .filter((f) => f.viernes.startsWith(ym))
                .map((f) => {
                  const libre = librePara(f, paquete);
                  const activo = f.viernes === fin;
                  const dom = new Date(`${f.viernes}T00:00:00Z`);
                  dom.setUTCDate(dom.getUTCDate() + 2);
                  const etiqueta = `${Number(f.viernes.slice(8))}–${dom.getUTCDate()}`;
                  return (
                    <button
                      key={f.viernes}
                      type="button"
                      disabled={!libre}
                      aria-pressed={activo}
                      aria-label={`${nombreFinDeSemana(f.viernes, lang)}${libre ? "" : t(", no disponible", ", not available")}`}
                      onClick={() => onChange(activo ? "" : f.viernes)}
                      className={cn(
                        "min-w-16 rounded-lg px-3 py-2 text-sm tabular-nums transition-colors",
                        activo
                          ? "bg-laguna-800 font-medium text-crema-50"
                          : libre
                            ? "bg-crema-50 text-ink-900 shadow-[inset_0_0_0_1px_var(--color-crema-300)] hover:bg-arena-300/60"
                            : "cursor-not-allowed bg-crema-200/70 text-ink-300 line-through decoration-ink-300/70",
                      )}
                    >
                      {etiqueta}
                    </button>
                  );
                })}
            </div>
          </div>
        ))}
      </div>
      {meses.length > MESES_INICIALES ? (
        <button type="button" onClick={() => setTodos(!todos)} className="mt-3 text-sm font-medium text-laguna-800 underline-offset-2 hover:underline">
          {todos ? t("Ver menos meses", "Show fewer months") : t(`Ver ${meses.length - MESES_INICIALES} meses más`, `Show ${meses.length - MESES_INICIALES} more months`)}
        </button>
      ) : null}
      {elegido ? (
        <p className="mt-3 text-sm text-ink-700" aria-live="polite">
          <span className="font-medium text-ink-900">{nombreFinDeSemana(elegido.viernes, lang)}</span>
          {paquete ? null : t(` · libre para `, ` · open for `) + libres.map((x) => textosPaquete(x, lang).nombre).join(", ")}
        </p>
      ) : null}
      {ninguno ? (
        <p className="mt-3 text-sm text-arena-700">
          {t(
            `No hay fines de semana libres${paquete ? ` para la ${nombreP}` : ""} en los próximos meses. Prueba otro paquete o cuéntanos tus fechas abajo.`,
            `There are no open weekends${paquete ? ` for the ${nombreP}` : ""} in the coming months. Try another package or tell us your dates below.`,
          )}
        </p>
      ) : null}
      {error ? <p className="mt-2 text-sm text-arena-700">{error}</p> : null}
    </fieldset>
  );
}

function Opcion({ name, value, checked, onChange, children }: { name: string; value: string; checked: boolean; onChange: (v: string) => void; children: React.ReactNode }) {
  return (
    <label className={cn("flex cursor-pointer items-start gap-3 rounded-lg border bg-crema-50 p-3 text-sm", checked ? "border-laguna-800 ring-2 ring-arena-500/40" : "border-crema-300")}>
      <input type="radio" name={name} value={value} checked={checked} onChange={() => onChange(value)} className="mt-0.5 accent-laguna-800" />
      <span>{children}</span>
    </label>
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
      {error ? <p className="mt-1.5 text-sm text-arena-700">{error}</p> : null}
    </div>
  );
}
