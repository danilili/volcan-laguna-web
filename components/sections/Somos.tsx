"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/cn";
import { formatMXN } from "@/lib/format";
import { useI18n } from "@/lib/use-lang";
import { CasaDatos } from "./CasaDatos";

export type CasaResumen = {
  slug: string;
  nombre: string;
  capacidad: number;
  recamaras: number;
  banos: number;
  precioNoche: number;
  imagenPrincipal: string;
  alt: string;
};

type Txt = { es: string; en: string };
type Opcion = { id: string; label: Txt; detalle: Txt; slugs: string[]; href?: string };

const opciones: Opcion[] = [
  {
    id: "2-4",
    label: { es: "2 a 4", en: "2 to 4" },
    detalle: { es: "Una casa pequeña con muelle y vista.", en: "A smaller house with a dock and a view." },
    slugs: ["los-mangos-para-4", "santuario-para-4"],
  },
  { id: "5-6", label: { es: "5 a 6", en: "5 to 6" }, detalle: { es: "Casa Moringa, entre los árboles.", en: "Casa Moringa, among the trees." }, slugs: ["moringa"] },
  {
    id: "7-10",
    label: { es: "7 a 10", en: "7 to 10" },
    detalle: { es: "Casa Santuario, con jacuzzi al lago.", en: "Casa Santuario, with a hot tub facing the lake." },
    slugs: ["santuario"],
  },
  {
    id: "11-12",
    label: { es: "11 a 12", en: "11 to 12" },
    detalle: { es: "Casa Los Mangos, la más amplia.", en: "Casa Los Mangos, the largest." },
    slugs: ["los-mangos"],
  },
  {
    id: "retiro",
    label: { es: "Retiro o evento", en: "Retreat or event" },
    detalle: { es: "Las tres casas juntas: retiros de hasta 21 personas.", en: "All three houses together: retreats for up to 21 people." },
    slugs: [],
    href: "/organiza-tu-retiro",
  },
];

/** "Somos…" group-size selector. Highlights the house(s) that fit. */
export function Somos({ casas, titulo, texto }: { casas: CasaResumen[]; titulo: string; texto?: string }) {
  const { lang, t, href } = useI18n();
  const [sel, setSel] = useState(opciones[2]);
  const elegidas = sel.slugs.map((s) => casas.find((c) => c.slug === s)).filter((c): c is CasaResumen => !!c);

  return (
    <div className="grid gap-8 lg:grid-cols-2 lg:items-center lg:gap-12">
      <div>
        <p className="mb-2 text-xs font-medium uppercase tracking-[0.18em] text-arena-600">{t("Encuentra tu casa", "Find your house")}</p>
        <h2 className="text-h2">{titulo}</h2>
        {texto ? <p className="mt-3 max-w-md text-lede text-ink-500">{texto}</p> : null}

        <div role="tablist" aria-label={t("Tamaño del grupo", "Group size")} className="mt-6 flex flex-wrap gap-2">
          {opciones.map((o) => {
            const active = o.id === sel.id;
            return (
              <button
                key={o.id}
                role="tab"
                aria-selected={active}
                onClick={() => setSel(o)}
                className={cn(
                  "h-11 rounded-pill border px-4 text-sm font-medium transition-colors duration-200",
                  active
                    ? "border-laguna-800 bg-laguna-800 text-crema-50"
                    : "border-laguna-800/20 bg-crema-50 text-laguna-800 hover:border-laguna-800/50",
                )}
              >
                {o.label[lang]}
              </button>
            );
          })}
        </div>
        <p className="mt-4 text-ink-700">{sel.detalle[lang]}</p>
      </div>

      <div role="tabpanel" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
        {sel.href ? (
          <Link
            href={href(sel.href)}
            className="group relative flex min-h-56 flex-col justify-end overflow-hidden rounded-card bg-laguna-900 p-5 text-crema-50 shadow-card"
          >
            <Image
              src="/images/general/retiros-01-tapetes-yoga.jpg"
              alt=""
              fill
              sizes="(min-width: 1024px) 40vw, 100vw"
              className="object-cover opacity-70 transition-transform duration-500 group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-laguna-950/80 to-transparent" />
            <div className="relative">
              <p className="font-display text-2xl">{t("Organiza tu retiro", "Host your retreat")}</p>
              <p className="mt-1 inline-flex items-center gap-1 text-sm text-crema-50/85">
                {t("Cotiza las casas juntas", "Get a quote for the houses together")} <Icon name="flecha" size={16} />
              </p>
            </div>
          </Link>
        ) : (
          elegidas.map((c) => (
            <Link
              key={c.slug}
              href={href(`/casas/${c.slug}`)}
              className="group flex items-center gap-4 rounded-card bg-crema-50 p-3 shadow-card transition-transform duration-200 hover:-translate-y-0.5"
            >
              <span className="relative block h-24 w-28 shrink-0 overflow-hidden rounded-[calc(var(--radius-card)-0.5rem)]">
                <Image
                  src={c.imagenPrincipal}
                  alt={c.alt}
                  fill
                  sizes="112px"
                  className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-display text-xl leading-tight text-laguna-900">{c.nombre}</span>
                <CasaDatos capacidad={c.capacidad} recamaras={c.recamaras} banos={c.banos} size={16} className="mt-1 text-ink-500" lang={lang} />
                <span className="mt-1 block text-sm">
                  <span className="font-medium text-laguna-900">{formatMXN(c.precioNoche)}</span> {t("/ noche", "MXN / night")}
                </span>
              </span>
              <Icon name="flecha" size={20} className="mr-1 text-arena-600" />
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
