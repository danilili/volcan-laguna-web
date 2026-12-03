"use client";

import { useEffect } from "react";
import { track, type EventName, type EventParams } from "@/lib/analytics";

/**
 * Sends one event when it renders (and again only if its params change). For
 * the server-rendered steps of the funnel. `unaVez` (e.g. the booking
 * reference) keeps a reload of the same page from counting twice.
 */
export function TrackEvent({ name, params = {}, unaVez }: { name: EventName; params?: EventParams; unaVez?: string }) {
  const clave = JSON.stringify(params);
  useEffect(() => {
    if (unaVez) {
      const k = `vl-track:${name}:${unaVez}`;
      try {
        if (sessionStorage.getItem(k)) return;
        sessionStorage.setItem(k, "1");
      } catch {}
    }
    track(name, JSON.parse(clave));
  }, [name, clave, unaVez]);
  return null;
}
