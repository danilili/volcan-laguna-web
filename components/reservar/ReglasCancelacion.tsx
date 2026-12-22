import { getCancelacion } from "@/lib/estancia";
import type { Lang } from "@/lib/i18n";

/** The three refund tiers. Plain markup, so the client booking form can show it too. */
export function ReglasCancelacion({ lang, className = "" }: { lang: Lang; className?: string }) {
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
