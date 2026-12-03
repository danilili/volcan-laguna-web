import Link from "next/link";
import { StaticMap } from "@/components/layout/StaticMap";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Reveal } from "@/components/ui/Reveal";
import type { T } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n-server";
import { mapsDirectionsUrl, site, whatsappUrl } from "@/lib/site";

/* Travel times by car, confirmed by Bea. */
const getComoLlegar = (t: T) => [
  { desde: "Santa María del Oro", tiempo: "≈ 20 min", nota: t("el pueblo, a 12 km", "the town, 12 km away") },
  { desde: "Tepic", tiempo: "≈ 1 h", nota: t("por la carretera a Santa María del Oro", "on the road to Santa María del Oro") },
  { desde: "Puerto Vallarta", tiempo: "≈ 2 h", nota: t("vía Compostela", "via Compostela") },
  { desde: "Guadalajara", tiempo: t("≈ 3 h 30 min", "≈ 3 h 30 min"), nota: t("por la autopista a Tepic", "on the toll highway to Tepic") },
];

export async function Mapa({ titulo, texto }: { titulo: string; texto?: string }) {
  const { t, href } = await getI18n();
  const comoLlegar = getComoLlegar(t);
  const a = site.address;
  return (
    <div className="grid items-center gap-8 lg:grid-cols-5 lg:gap-12">
      <Reveal className="lg:col-span-3">
        <StaticMap zoom={13} />
      </Reveal>
      <Reveal delay={0.08} className="lg:col-span-2">
        <p className="mb-2 text-xs font-medium uppercase tracking-[0.18em] text-arena-600">{t("Cómo llegar", "Getting here")}</p>
        <h2 className="text-h2">{titulo}</h2>
        {texto ? <p className="mt-3 text-lede text-ink-500">{texto}</p> : null}
        <address className="mt-4 flex items-start gap-2 text-ink-700 not-italic">
          <Icon name="ubicacion" size={20} className="mt-0.5 text-selva-600" />
          <span>
            {a.street}, {a.neighborhood}, {a.city}, {a.stateShort} {a.zip}
          </span>
        </address>
        <ul className="mt-4 divide-y divide-crema-300 border-y border-crema-300 text-sm">
          {comoLlegar.map((c) => (
            <li key={c.desde} className="flex items-baseline justify-between gap-3 py-2.5">
              <span>
                <span className="font-medium text-laguna-900">{t("Desde", "From")} {c.desde}</span>
                <span className="hidden text-ink-500 sm:inline"> · {c.nota}</span>
              </span>
              <span className="whitespace-nowrap text-ink-700">{c.tiempo}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm">
          <Link href={href("/contacto") + "#croquis"} className="font-medium text-laguna-700 underline underline-offset-2">
            {t("Ver el croquis desde el pueblo", "See the route sketch from town")}
          </Link>
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button href={mapsDirectionsUrl} variant="secondary">
            <Icon name="ubicacion" size={18} /> {t("Abrir en Maps", "Open in Maps")}
          </Button>
          <Button href={whatsappUrl(t("Hola, ¿me ayudan con indicaciones para llegar a Volcán Laguna?", "Hi, could you help me with directions to Volcán Laguna?"))} variant="whatsapp">
            <Icon name="whatsapp" size={18} /> WhatsApp
          </Button>
        </div>
      </Reveal>
    </div>
  );
}
