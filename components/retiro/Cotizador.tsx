"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Button, type ButtonProps } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { track } from "@/lib/analytics";
import { cn } from "@/lib/cn";
import { useI18n } from "@/lib/use-lang";

/**
 * The retreat quote form in a pop-up. It opens from any <AbrirCotizador>
 * button on the page, from a #cotizar link (also arriving from another page,
 * e.g. /organiza-tu-retiro#cotizar) and from the floating button.
 */

const EVENTO = "vl:abrir-cotizador";
export const HASH_COTIZAR = "cotizar";

export function AbrirCotizador({ origen, children, ...props }: Omit<ButtonProps, "href" | "onClick"> & { origen: string }) {
  return (
    <Button {...(props as ButtonProps)} type="button" onClick={() => window.dispatchEvent(new CustomEvent(EVENTO, { detail: origen }))}>
      {children}
    </Button>
  );
}

export function CotizadorDialog({ titulo, lede, children }: { titulo: string; lede?: string; children: ReactNode }) {
  const { t } = useI18n();
  const dialog = useRef<HTMLDialogElement>(null);
  const [flotante, setFlotante] = useState(false);

  const abrir = useCallback((origen: string) => {
    const el = dialog.current;
    if (!el || el.open) return;
    el.showModal();
    document.documentElement.style.overflow = "hidden";
    track("quote_open", { origen });
  }, []);

  const alCerrar = () => {
    document.documentElement.style.removeProperty("overflow");
    // Drop #cotizar so the same link can open it again.
    if (window.location.hash === `#${HASH_COTIZAR}`) history.replaceState(null, "", window.location.pathname + window.location.search);
  };

  useEffect(() => {
    const porEvento = (e: Event) => abrir((e as CustomEvent<string>).detail || "boton");
    const porHash = () => {
      if (window.location.hash === `#${HASH_COTIZAR}`) abrir(document.referrer && !document.referrer.includes(window.location.pathname) ? "otra_pagina" : "enlace");
    };
    porHash();
    window.addEventListener(EVENTO, porEvento);
    window.addEventListener("hashchange", porHash);
    // Floating button once the hero's own button has scrolled away.
    const onScroll = () => setFlotante(window.scrollY > window.innerHeight * 0.6);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener(EVENTO, porEvento);
      window.removeEventListener("hashchange", porHash);
      window.removeEventListener("scroll", onScroll);
      document.documentElement.style.removeProperty("overflow");
    };
  }, [abrir]);

  return (
    <>
      <button
        type="button"
        onClick={() => abrir("flotante")}
        aria-hidden={!flotante}
        tabIndex={flotante ? 0 : -1}
        className={cn(
          "fixed bottom-4 left-4 z-40 inline-flex h-14 items-center gap-2 rounded-pill bg-arena-500 px-5 font-medium text-laguna-950 shadow-float transition-[opacity,transform] duration-200 hover:bg-arena-600 sm:bottom-6 sm:left-6",
          flotante ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0",
        )}
        style={{ marginBottom: "env(safe-area-inset-bottom)" }}
      >
        <Icon name="calendario" size={20} /> {t("Cotiza tu retiro", "Get a quote")}
      </button>

      <dialog
        ref={dialog}
        onClose={alCerrar}
        aria-labelledby="cotizador-titulo"
        className="m-0 h-[100dvh] max-h-none w-screen max-w-none bg-crema-100 p-0 text-ink-900 backdrop:bg-laguna-950/70 sm:m-auto sm:h-auto sm:max-h-[92dvh] sm:w-[min(48rem,94vw)] sm:rounded-card sm:shadow-float"
      >
        <div className="flex h-full max-h-[inherit] flex-col">
          <header className="flex shrink-0 items-start justify-between gap-4 border-b border-crema-200 bg-crema-100 px-4 py-3 sm:px-6 sm:py-4">
            <div>
              <h2 id="cotizador-titulo" className="font-display text-2xl text-laguna-900">
                {titulo}
              </h2>
              {lede ? <p className="mt-1 text-sm text-ink-700">{lede}</p> : null}
            </div>
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              aria-label={t("Cerrar el cotizador", "Close the quote form")}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-crema-200"
            >
              <Icon name="cerrar" size={22} />
            </button>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-6">{children}</div>
        </div>
      </dialog>
    </>
  );
}
