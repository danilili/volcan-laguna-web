"use client";

import { useState } from "react";
import { useI18n } from "@/lib/use-lang";

/**
 * YouTube embed behind a click: shows YouTube's thumbnail and a play button,
 * and only loads the (heavy) player iframe when the visitor asks for it.
 * Uses youtube-nocookie.com so nothing is tracked before playing.
 */
export function YouTubeVideo({ id, titulo, etiqueta }: { id: string; titulo: string; etiqueta?: string }) {
  const { t } = useI18n();
  const [started, setStarted] = useState(false);

  return (
    <div className="relative aspect-video overflow-hidden rounded-card bg-laguna-950 shadow-card">
      {started ? (
        <iframe
          className="absolute inset-0 h-full w-full"
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1`}
          title={titulo}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      ) : (
        <button
          type="button"
          onClick={() => setStarted(true)}
          aria-label={`${t("Reproducir", "Play")}: ${titulo}`}
          className="group absolute inset-0 flex items-center justify-center"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- remote YouTube thumbnail, not worth an images config */}
          <img
            src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`}
            alt=""
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-laguna-950/60 via-laguna-950/10 to-transparent" />
          <span className="relative flex h-20 w-20 items-center justify-center rounded-full bg-crema-50/95 text-laguna-900 shadow-card transition-transform duration-200 group-hover:scale-105 group-focus-visible:scale-105 sm:h-24 sm:w-24">
            <svg width="36" height="36" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
              <path d="M8 5.5v13l11-6.5z" />
            </svg>
          </span>
          <span className="absolute right-4 bottom-4 left-4 text-left text-sm text-crema-50 sm:text-base">{etiqueta ?? t("Video · 4 min · con sonido", "Video · 4 min · with sound")}</span>
        </button>
      )}
    </div>
  );
}
