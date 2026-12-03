import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { cancelacion, enLaCasa, llegada } from "@/lib/estancia";
import { site } from "@/lib/site";

/** Arrival with Rox, what the property has and the cancellation policy, in three cards. */
export function TuEstancia({ className = "" }: { className?: string }) {
  return (
    <section className={className} aria-labelledby="tu-estancia-titulo">
      <h2 id="tu-estancia-titulo" className="font-display text-2xl text-laguna-900 sm:text-3xl">
        Antes de llegar
      </h2>
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        <div className="rounded-card bg-crema-50 p-5 shadow-card">
          <p className="flex items-center gap-2 font-medium text-laguna-900">
            <Icon name="casa" size={20} className="text-selva-600" /> {llegada.titulo}
          </p>
          <p className="mt-2 text-sm text-ink-700">{llegada.texto}</p>
          <p className="mt-2 text-sm text-ink-500">
            Entrada a partir de las {site.checkIn} · salida a las {site.checkOut}. {llegada.nota}
          </p>
        </div>

        <div className="rounded-card bg-crema-50 p-5 shadow-card">
          <p className="font-medium text-laguna-900">En el terreno</p>
          <ul className="mt-2 space-y-2.5">
            {enLaCasa.map((e) => (
              <li key={e.titulo} className="flex gap-2.5 text-sm">
                <Icon name={e.icon} size={20} className="mt-0.5 text-selva-600" />
                <span>
                  <span className="font-medium text-ink-900">{e.titulo}.</span> <span className="text-ink-700">{e.texto}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-card bg-crema-50 p-5 shadow-card">
          <p className="flex items-center gap-2 font-medium text-laguna-900">
            <Icon name="calendario" size={20} className="text-selva-600" /> {cancelacion.nombre}
          </p>
          <PoliticaCancelacion className="mt-2" />
          <Link href="/legal/terminos#cancelaciones" className="mt-3 inline-block text-sm font-medium text-laguna-700 underline underline-offset-2">
            Términos completos
          </Link>
        </div>
      </div>
    </section>
  );
}

/** The three refund tiers; also shown in the checkout. */
export function PoliticaCancelacion({ className = "" }: { className?: string }) {
  return (
    <dl className={`space-y-2 text-sm ${className}`}>
      {cancelacion.reglas.map((r) => (
        <div key={r.reembolso}>
          <dt className="font-medium text-ink-900">{r.reembolso}</dt>
          <dd className="text-ink-700">{r.cuando}.</dd>
        </div>
      ))}
      <p className="pt-1 text-xs text-ink-500">{cancelacion.resumen}</p>
    </dl>
  );
}
