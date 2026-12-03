import Image from "next/image";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { getDesdeElPueblo } from "@/lib/estancia";
import { getI18n } from "@/lib/i18n-server";
import { mapsDirectionsUrl } from "@/lib/site";

/** Route sketch from the town of Santa María del Oro down to the house (pnpm render:croquis). */
export async function Croquis() {
  const { lang, t } = await getI18n();
  const desdeElPueblo = getDesdeElPueblo(lang);
  return (
    <div id="croquis" className="grid scroll-mt-24 items-start gap-8 md:grid-cols-2 lg:gap-12">
      <figure>
        <div className="overflow-hidden rounded-card bg-laguna-100 shadow-card">
          <Image
            src="/images/mapa/croquis.jpg"
            alt={t(`Croquis: ruta en coche desde el centro de Santa María del Oro hasta Volcán Laguna, ${desdeElPueblo.km} km`, `Route sketch: the drive from the center of Santa María del Oro to Volcán Laguna, ${desdeElPueblo.km} km`)}
            width={1440}
            height={1800}
            sizes="(min-width: 768px) 45vw, 100vw"
            className="h-auto w-full"
          />
        </div>
        <figcaption className="mt-2 text-xs text-ink-500">© OpenStreetMap contributors</figcaption>
      </figure>
      <div>
        <p className="mb-2 text-xs font-medium uppercase tracking-[0.18em] text-arena-600">{t("Croquis", "Route sketch")}</p>
        <h2 className="text-h2">{t("Del pueblo a la casa", "From town to the house")}</h2>
        <p className="mt-3 text-lede text-ink-500">
          {t(`Desde Santa María del Oro son ${desdeElPueblo.km} km, unos ${desdeElPueblo.minutos} minutos en coche.`, `From Santa María del Oro it is ${desdeElPueblo.km} km, about ${desdeElPueblo.minutos} minutes by car.`)}
        </p>
        <ol className="mt-5 space-y-3">
          {desdeElPueblo.pasos.map((p, i) => (
            <li key={p} className="flex gap-3 text-ink-700">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-laguna-900 text-sm font-medium text-crema-50">{i + 1}</span>
              <span className="pt-0.5">{p}</span>
            </li>
          ))}
        </ol>
        <Button href={mapsDirectionsUrl} variant="secondary" className="mt-6">
          <Icon name="ubicacion" size={18} /> {t("Abrir la ruta en Maps", "Open the route in Maps")}
        </Button>
      </div>
    </div>
  );
}
