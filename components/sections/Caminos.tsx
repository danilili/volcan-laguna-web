import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { Reveal } from "@/components/ui/Reveal";
import { getImagen } from "@/lib/content";
import { getI18n } from "@/lib/i18n-server";
import type { T } from "@/lib/i18n";

type Camino = { href: string; eyebrow: string; titulo: string; detalle: string; src: string; alt: string };

const getCaminos = (t: T): Camino[] => [
  {
    href: "#somos",
    eyebrow: t("Hospedaje", "Stay"),
    titulo: t("Las casas", "The houses"),
    detalle: t("Tres casas con acceso privado a la laguna.", "Three houses with private access to the lake."),
    src: "/images/santuario/santuario-04-jacuzzi-vista-lago.jpg",
    alt: t("Jacuzzi con vista a la laguna, Casa Santuario", "Hot tub overlooking the lake, Casa Santuario"),
  },
  {
    href: "/retiros",
    eyebrow: t("Retiros", "Retreats"),
    titulo: t("Retiros holísticos", "Holistic retreats"),
    detalle: t("Yoga, sonido, ceremonia y temazcal frente al agua.", "Yoga, sound, ceremony and temazcal by the water."),
    src: "/images/retiro-junio-2026/retiro-junio-05-cuencos-de-cuarzo.jpg",
    alt: t("Sesión de cuencos de cuarzo durante un retiro en Volcán Laguna", "Crystal singing bowl session during a retreat at Volcán Laguna"),
  },
];

/** Two equal doors right under the hero: Bea wants retreats as visible as the houses. */
export async function Caminos() {
  const { lang, t, href } = await getI18n();
  const caminos = getCaminos(t);
  return (
    <div>
      <h2 className="sr-only">{t("Qué buscas en Volcán Laguna", "What brings you to Volcán Laguna")}</h2>
      <div className="grid grid-cols-2 gap-3 sm:gap-6">
        {caminos.map((c, i) => {
          const img = getImagen(c.src, c.alt, lang);
          return (
            <Reveal key={c.href} delay={i * 0.08}>
              <Link
                href={c.href.startsWith("#") ? c.href : href(c.href)}
                className="group relative flex aspect-[3/4] flex-col justify-end overflow-hidden rounded-card text-crema-50 shadow-card sm:aspect-[16/10]"
              >
                <Image
                  src={img.src}
                  alt={img.alt}
                  fill
                  sizes="(min-width: 640px) 50vw, 50vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-laguna-950/85 via-laguna-950/30 to-transparent" />
                <span className="relative p-4 sm:p-7">
                  <span className="block text-[0.7rem] font-medium uppercase tracking-[0.18em] text-arena-300 sm:text-xs">{c.eyebrow}</span>
                  <span className="mt-1 block font-display text-xl leading-tight sm:text-3xl">{c.titulo}</span>
                  <span className="mt-1.5 hidden text-crema-50/85 sm:block">{c.detalle}</span>
                  <span className="mt-3 inline-flex items-center gap-1.5 rounded-pill bg-crema-50/15 px-3 py-1.5 text-sm font-medium backdrop-blur-sm transition-colors group-hover:bg-arena-500 group-hover:text-laguna-950">
                    {t("Ver más", "See more")}
                    <Icon name="flecha" size={14} />
                  </span>
                </span>
              </Link>
            </Reveal>
          );
        })}
      </div>
    </div>
  );
}
