"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef } from "react";
import { Icon } from "@/components/ui/Icon";
import { useI18n } from "@/lib/use-lang";

export type FotoGaleria = { src: string; alt: string; width: number; height: number };
export type AreaGaleria = { nombre: string; fotos: FotoGaleria[] };

/**
 * Airbnb-style "recorrido": one tile per area (Recámara 1, Cocina…). A tile
 * opens the full photo tour in a modal, already scrolled to that area.
 */
export function CasaGaleria({ casa, areas }: { casa: string; areas: AreaGaleria[] }) {
  const { t } = useI18n();
  const dialog = useRef<HTMLDialogElement>(null);
  const secciones = useRef<(HTMLElement | null)[]>([]);

  const irA = useCallback((i: number, behavior: ScrollBehavior = "smooth") => {
    secciones.current[i]?.scrollIntoView({ block: "start", behavior });
  }, []);

  // The native dialog does not lock the page behind it; do it by hand.
  const abrir = (i: number) => {
    const el = dialog.current;
    if (!el) return;
    if (!el.open) el.showModal();
    document.documentElement.style.overflow = "hidden";
    requestAnimationFrame(() => irA(i, "instant"));
  };

  // Runs for the close button and for Esc alike.
  // (The close event is async: skip it if the tour was reopened meanwhile.)
  const alCerrar = () => {
    if (!dialog.current?.open) document.documentElement.style.removeProperty("overflow");
  };

  // Never leave the page locked if the component goes away while open.
  useEffect(
    () => () => {
      document.documentElement.style.removeProperty("overflow");
    },
    [],
  );

  const total = areas.reduce((n, a) => n + a.fotos.length, 0);

  return (
    <section className="mt-10" aria-labelledby="recorrido-titulo">
      <div className="mb-4 flex items-end justify-between gap-4">
        <h2 id="recorrido-titulo" className="font-display text-2xl text-laguna-900 sm:text-3xl">
          {t("Recorrido por la casa", "Tour the house")}
        </h2>
        <button type="button" onClick={() => abrir(0)} className="shrink-0 text-sm font-medium text-laguna-700 underline underline-offset-2">
          {t(`Ver las ${total} fotos`, `See all ${total} photos`)}
        </button>
      </div>

      <ul className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3">
        {areas.map((a, i) => (
          <li key={a.nombre}>
            <button type="button" onClick={() => abrir(i)} className="group block w-full text-left">
              <span className="relative block aspect-[4/3] overflow-hidden rounded-card bg-crema-200">
                <Image
                  src={a.fotos[0].src}
                  alt={a.fotos[0].alt}
                  fill
                  sizes="(min-width: 1024px) 20vw, (min-width: 640px) 30vw, 50vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
              </span>
              <span className="mt-2 block font-medium text-ink-900">{a.nombre}</span>
              <span className="block text-sm text-ink-500">
                {a.fotos.length} {a.fotos.length === 1 ? t("foto", "photo") : t("fotos", "photos")}
              </span>
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialog}
        onClose={alCerrar}
        aria-labelledby="recorrido-modal-titulo"
        className="m-0 h-[100dvh] max-h-none w-screen max-w-none bg-crema-50 p-0 text-ink-900 backdrop:bg-laguna-950/70"
      >
        <div className="flex h-full flex-col">
          <header className="shrink-0 border-b border-crema-200 bg-crema-50">
            <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
              <h2 id="recorrido-modal-titulo" className="font-display text-xl text-laguna-900">
                {casa}
              </h2>
              <button
                type="button"
                onClick={() => dialog.current?.close()}
                aria-label={t("Cerrar el recorrido", "Close the tour")}
                className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-crema-200"
              >
                <Icon name="cerrar" size={22} />
              </button>
            </div>
            <nav aria-label={t("Áreas de la casa", "Areas of the house")} className="mx-auto max-w-4xl overflow-x-auto px-4 pb-3 sm:px-6">
              <ul className="flex gap-2">
                {areas.map((a, i) => (
                  <li key={a.nombre} className="shrink-0">
                    <button
                      type="button"
                      onClick={() => irA(i)}
                      className="h-9 rounded-pill border border-laguna-800/20 px-3.5 text-sm text-laguna-800 hover:border-laguna-800/50"
                    >
                      {a.nombre}
                    </button>
                  </li>
                ))}
              </ul>
            </nav>
          </header>

          <div className="flex-1 overflow-y-auto overscroll-contain">
            <div className="mx-auto max-w-4xl px-4 pt-6 pb-16 sm:px-6">
              {areas.map((a, i) => (
                    <section
                      key={a.nombre}
                      ref={(el) => {
                        secciones.current[i] = el;
                      }}
                      className="scroll-mt-4 pb-10"
                      aria-label={a.nombre}
                    >
                      <h3 className="mb-3 font-display text-2xl text-laguna-900">{a.nombre}</h3>
                      <ul className="grid grid-cols-2 gap-2 sm:gap-3">
                        {a.fotos.map((f, k) => (
                          <li key={f.src} className={k % 3 === 0 || (k % 3 === 1 && k === a.fotos.length - 1) ? "col-span-2" : ""}>
                            <Image
                              src={f.src}
                              alt={f.alt}
                              width={f.width}
                              height={f.height}
                              sizes="(min-width: 896px) 860px, 100vw"
                              className="h-auto w-full rounded-lg"
                            />
                          </li>
                        ))}
                      </ul>
                    </section>
                  ))}
            </div>
          </div>
        </div>
      </dialog>
    </section>
  );
}
