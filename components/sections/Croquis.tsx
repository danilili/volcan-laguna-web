import Image from "next/image";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { desdeElPueblo } from "@/lib/estancia";
import { mapsDirectionsUrl } from "@/lib/site";

/** Route sketch from the town of Santa María del Oro down to the house (pnpm render:croquis). */
export function Croquis() {
  return (
    <div id="croquis" className="grid scroll-mt-24 items-start gap-8 md:grid-cols-2 lg:gap-12">
      <figure>
        <div className="overflow-hidden rounded-card bg-laguna-100 shadow-card">
          <Image
            src="/images/mapa/croquis.jpg"
            alt={`Croquis: ruta en coche desde el centro de Santa María del Oro hasta Volcán Laguna, ${desdeElPueblo.km} km`}
            width={1440}
            height={1800}
            sizes="(min-width: 768px) 45vw, 100vw"
            className="h-auto w-full"
          />
        </div>
        <figcaption className="mt-2 text-xs text-ink-500">© OpenStreetMap contributors</figcaption>
      </figure>
      <div>
        <p className="mb-2 text-xs font-medium uppercase tracking-[0.18em] text-arena-600">Croquis</p>
        <h2 className="text-h2">Del pueblo a la casa</h2>
        <p className="mt-3 text-lede text-ink-500">
          Desde Santa María del Oro son {desdeElPueblo.km} km, unos {desdeElPueblo.minutos} minutos en coche.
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
          <Icon name="ubicacion" size={18} /> Abrir la ruta en Maps
        </Button>
      </div>
    </div>
  );
}
