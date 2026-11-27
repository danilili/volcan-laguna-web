"use client";

import { useActionState, useId, useState } from "react";
import Link from "next/link";
import { cotizarRetiro, type EstadoRetiro } from "@/app/organiza-tu-retiro/actions";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/cn";
import { formatMXN } from "@/lib/format";
import { EXPERIENCIAS, MAXIMO_RETIRO, PAQUETES, estimado, getPaquete } from "@/lib/retiro";
import { whatsappUrl } from "@/lib/site";

/**
 * Retreat quote request. Submits to `cotizarRetiro`, which sends it to n8n
 * ("VL · cotizacion-retiro": WhatsApp to Bea). Nothing is booked or charged;
 * the estimate is only the package price × participants from the proposal.
 */

const inicial: EstadoRetiro = { errores: {} };
const MENSAJE_WA = "Hola, quiero cotizar un retiro en Volcán Laguna.";

export function FormularioRetiro({ token }: { token: string }) {
  const [estado, action, pending] = useActionState(cotizarRetiro, inicial);
  const v = estado.valores ?? {};
  const e = estado.errores;
  const id = useId();
  const [paquete, setPaquete] = useState(v.paquete ?? "");
  const [participantes, setParticipantes] = useState(v.participantes ?? "");
  const [diasExtra, setDiasExtra] = useState(v.diasExtra ?? "0");

  if (estado.enviado) {
    return (
      <div role="status" className="rounded-card bg-crema-50 p-6 text-center shadow-card">
        <Icon name="check" size={32} className="mx-auto text-selva-600" />
        <h3 className="mt-3 font-display text-2xl text-laguna-900">¡Recibimos tu solicitud!</h3>
        <p className="mt-2 text-ink-700">Te escribimos por WhatsApp para platicar tu retiro, revisar fechas y mandarte la propuesta.</p>
      </div>
    );
  }

  const p = getPaquete(paquete);
  const n = Number(participantes);
  const total = p && Number.isInteger(n) && n > 0 && n <= p.maximo ? estimado(p, n, Number(diasExtra) || 0) : null;

  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="token" value={token} />
      {/* Trap for bots: people never see this field, so it must arrive empty. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Sitio web
          <input type="text" name="sitio_web" tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Campo id={`${id}-nombre`} label="Nombre completo" error={e.nombre}>
          <input id={`${id}-nombre`} name="nombre" type="text" required minLength={3} maxLength={120} autoComplete="name" defaultValue={v.nombre} className={input(e.nombre)} />
        </Campo>
        <Campo id={`${id}-telefono`} label="Teléfono con WhatsApp" error={e.telefono}>
          <input id={`${id}-telefono`} name="telefono" type="tel" required inputMode="tel" autoComplete="tel" placeholder="33 1234 5678" defaultValue={v.telefono} className={input(e.telefono)} />
        </Campo>
        <Campo id={`${id}-correo`} label="Correo" hint="Opcional." error={e.correo}>
          <input id={`${id}-correo`} name="correo" type="email" maxLength={160} autoComplete="email" defaultValue={v.correo} className={input(e.correo)} />
        </Campo>
        <Campo id={`${id}-tipo`} label="¿Qué tipo de retiro?" hint="Yoga, meditación, sound healing, equipo de trabajo…">
          <input id={`${id}-tipo`} name="tipo" type="text" maxLength={120} defaultValue={v.tipo} className={input()} />
        </Campo>
      </div>

      <fieldset>
        <legend className="text-sm font-medium text-ink-900">Paquete</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {PAQUETES.map((x) => (
            <Opcion key={x.id} name="paquete" value={x.id} checked={paquete === x.id} onChange={setPaquete}>
              <span className="font-medium text-ink-900">{x.nombre}</span>
              <span className="block text-xs text-ink-500">
                {x.casas} · {formatMXN(x.precio)} por participante · de {x.minimo} a {x.maximo} personas
              </span>
            </Opcion>
          ))}
          <Opcion name="paquete" value="" checked={paquete === ""} onChange={setPaquete}>
            <span className="font-medium text-ink-900">Aún no sé</span>
            <span className="block text-xs text-ink-500">Te ayudamos a elegir según tu grupo.</span>
          </Opcion>
        </div>
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-2">
        <Campo id={`${id}-participantes`} label="Participantes esperados" hint={`Hasta ${MAXIMO_RETIRO} personas en total.`} error={e.participantes}>
          <input id={`${id}-participantes`} name="participantes" type="number" required min={1} max={MAXIMO_RETIRO} inputMode="numeric" value={participantes} onChange={(ev) => setParticipantes(ev.target.value)} className={input(e.participantes)} />
        </Campo>
        <Campo id={`${id}-fechas`} label="Fechas tentativas" hint="Un fin de semana, un mes o varias opciones." error={e.fechas}>
          <input id={`${id}-fechas`} name="fechas" type="text" required maxLength={160} placeholder="Ej. 12 al 14 de marzo de 2027" defaultValue={v.fechas} className={input(e.fechas)} />
        </Campo>
        <Campo id={`${id}-dias`} label="Noches extra" hint="El paquete es de 3 días y 2 noches.">
          <select id={`${id}-dias`} name="diasExtra" value={diasExtra} onChange={(ev) => setDiasExtra(ev.target.value)} className={input()}>
            <option value="0">Ninguna</option>
            <option value="1">1 noche extra</option>
            <option value="2">2 noches extra</option>
          </select>
        </Campo>
      </div>

      <fieldset>
        <legend className="text-sm font-medium text-ink-900">Experiencias adicionales</legend>
        <p className="mt-0.5 text-xs text-ink-500">Opcional; se cotizan aparte.</p>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {EXPERIENCIAS.map((x) => (
            <label key={x.id} className="flex cursor-pointer items-start gap-3 rounded-lg border border-crema-300 bg-crema-50 p-3 text-sm has-[:checked]:border-laguna-800">
              <input type="checkbox" name="experiencias" value={x.id} defaultChecked={v.experiencias?.includes(x.id)} className="mt-0.5 accent-laguna-800" />
              <span>
                <span className="font-medium text-ink-900">{x.nombre}</span>
                <span className="block text-xs text-ink-500">{x.detalle}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <Campo id={`${id}-mensaje`} label="Cuéntanos de tu retiro" hint="Actividades, necesidades de espacio, alimentación especial…" error={e.mensaje}>
        <textarea id={`${id}-mensaje`} name="mensaje" rows={4} maxLength={500} defaultValue={v.mensaje} className={cn(input(e.mensaje), "resize-y")} />
      </Campo>

      {p ? (
        <div className="rounded-card bg-crema-100 p-4 text-sm text-ink-700" aria-live="polite">
          {total !== null ? (
            <p>
              <span className="font-medium text-ink-900">Estimado: {formatMXN(total)}</span> ({p.nombre}
              {n < p.minimo ? `, mínimo ${p.minimo} participantes` : `, ${n} participantes`}
              {Number(diasExtra) > 0 ? ` + ${diasExtra} noche${diasExtra === "1" ? "" : "s"} extra` : ""}). Sin experiencias adicionales.
            </p>
          ) : Number.isInteger(n) && n > p.maximo ? null : (
            <p>Escribe cuántos participantes esperas para ver un estimado.</p>
          )}
          {Number.isInteger(n) && n > p.maximo ? <p className="mt-1 text-arena-700">{p.nombre} recibe hasta {p.maximo} personas en total.</p> : null}
          <p className="mt-1 text-xs text-ink-500">Es una referencia: la propuesta final la confirmamos contigo.</p>
        </div>
      ) : null}

      {e.general ? (
        <div role="alert" className="rounded-card border border-arena-300 bg-arena-100 p-4 text-sm text-arena-700">
          <p>{e.general}</p>
          <a href={whatsappUrl(MENSAJE_WA)} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1.5 font-medium text-laguna-800 underline-offset-2 hover:underline">
            <Icon name="whatsapp" size={16} /> Abrir WhatsApp
          </a>
        </div>
      ) : null}

      <Button type="submit" disabled={pending} fullWidth size="lg" aria-busy={pending}>
        {pending ? "Enviando…" : "Solicitar propuesta"}
        {pending ? null : <Icon name="flecha" size={20} />}
      </Button>

      <p className="text-xs text-ink-500">
        No se aparta ninguna fecha ni se cobra nada al enviar. Al enviar aceptas el{" "}
        <Link href="/legal/privacidad" className="underline underline-offset-2">
          aviso de privacidad
        </Link>
        .
      </p>
    </form>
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
