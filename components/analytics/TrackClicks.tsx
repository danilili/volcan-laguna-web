"use client";

import { useEffect } from "react";
import { track, type EventName, type EventParams } from "@/lib/analytics";

/**
 * One click listener for the whole site: every WhatsApp link (wa.me) sends
 * `whatsapp_click` (place it with `data-ubicacion`), and any element with `data-track` sends its event.
 */
export function TrackClicks() {
  useEffect(() => {
    const onClick = (ev: MouseEvent) => {
      const el = ev.target instanceof Element ? ev.target : null;
      if (!el) return;
      const marcado = el.closest<HTMLElement>("[data-track]");
      if (marcado?.dataset.track) {
        let params: EventParams = {};
        try {
          params = JSON.parse(marcado.dataset.trackParams ?? "{}");
        } catch {}
        track(marcado.dataset.track as EventName, params);
      }
      const a = el.closest<HTMLAnchorElement>("a[href]");
      if (a && /(^|\/\/)(wa\.me|api\.whatsapp\.com)\//.test(a.href)) {
        const zona = a.dataset.ubicacion ?? (a.closest("header") ? "encabezado" : a.closest("footer") ? "pie" : a.classList.contains("fixed") ? "flotante" : "pagina");
        track("whatsapp_click", { ubicacion: zona });
      }
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);
  return null;
}
