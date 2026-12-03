import { Suspense } from "react";
import { getFinDeSemanaAbierto } from "@/lib/beds24";
import { isCasaSlug } from "@/lib/beds24/client";
import { cn } from "@/lib/cn";
import type { Lang } from "@/lib/i18n";

/**
 * Tag on the "para 4" cards. Default "Lun–jue"; when Beds24 has opened the
 * coming weekend for that variant it becomes "¡Este fin de semana
 * disponible!". The Beds24 read is cached about a minute and streams in
 * behind the default, so the static cards never wait on it.
 */
export function EtiquetaVariante({ slug, className, lang = "es" }: { slug: string; className?: string; lang?: Lang }) {
  return (
    <Suspense fallback={<Etiqueta abierto={false} className={className} lang={lang} />}>
      <EtiquetaEnVivo slug={slug} className={className} lang={lang} />
    </Suspense>
  );
}

async function EtiquetaEnVivo({ slug, className, lang }: { slug: string; className?: string; lang: Lang }) {
  const abierto = isCasaSlug(slug) ? await getFinDeSemanaAbierto(slug) : false;
  return <Etiqueta abierto={abierto} className={className} lang={lang} />;
}

function Etiqueta({ abierto, className, lang }: { abierto: boolean; className?: string; lang: Lang }) {
  return abierto ? (
    <span className={cn("rounded-pill bg-selva-600 px-2.5 py-1 text-xs font-medium text-crema-50 shadow-float", className)}>{lang === "en" ? "Open this weekend!" : "¡Este fin de semana disponible!"}</span>
  ) : (
    <span className={cn("rounded-pill bg-arena-500 px-2.5 py-1 text-xs font-medium text-laguna-950", className)}>{lang === "en" ? "Mon–Thu" : "Lun–jue"}</span>
  );
}
