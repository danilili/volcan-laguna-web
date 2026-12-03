import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { getCancelacion, getEnLaCasa, getLlegada } from "@/lib/estancia";
import { getI18n } from "@/lib/i18n-server";
import { site } from "@/lib/site";

/** Arrival with Rox, what the property has and the cancellation policy, in three cards. */
export async function TuEstancia({ className = "" }: { className?: string }) {
  const { lang, t, href } = await getI18n();
  const llegada = getLlegada(lang);
  const cancelacion = getCancelacion(lang);
  return (
    <section className={className} aria-labelledby="tu-estancia-titulo">
      <h2 id="tu-estancia-titulo" className="font-display text-2xl text-laguna-900 sm:text-3xl">
        {t("Antes de llegar", "Before you arrive")}
      </h2>
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        <div className="rounded-card bg-crema-50 p-5 shadow-card">
          <p className="flex items-center gap-2 font-medium text-laguna-900">
            <Icon name="casa" size={20} className="text-selva-600" /> {llegada.titulo}
          </p>
          <p className="mt-2 text-sm text-ink-700">{llegada.texto}</p>
          <p className="mt-2 text-sm text-ink-500">
            {t(`Entrada a partir de las ${site.checkIn} · salida a las ${site.checkOut}.`, `Check-in from ${site.checkIn} · check-out by ${site.checkOut}.`)} {llegada.nota}
          </p>
        </div>

        <div className="rounded-card bg-crema-50 p-5 shadow-card">
          <p className="font-medium text-laguna-900">{t("En el terreno", "On the property")}</p>
          <ul className="mt-2 space-y-2.5">
            {getEnLaCasa(lang).map((e) => (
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
          <Link href={href("/legal/terminos") + "#cancelaciones"} className="mt-3 inline-block text-sm font-medium text-laguna-700 underline underline-offset-2">
            {t("Términos completos", "Full terms")}
          </Link>
        </div>
      </div>
    </section>
  );
}

/** The three refund tiers; also shown in the checkout. */
export async function PoliticaCancelacion({ className = "" }: { className?: string }) {
  const { lang } = await getI18n();
  const cancelacion = getCancelacion(lang);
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
