"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { useI18n } from "@/lib/use-lang";

/**
 * "En esta página" navigation for long content pages: a sticky sidebar on
 * desktop and a sticky, horizontally scrolling chip bar on phones. The
 * section being read is highlighted (IntersectionObserver on the headings).
 */

export type ItemIndice = { id: string; titulo: string };

export function IndiceLateral({ items }: { items: ItemIndice[] }) {
  const { t } = useI18n();
  const [activo, setActivo] = useState(items[0]?.id ?? "");

  useEffect(() => {
    const els = items.map((i) => document.getElementById(i.id)).filter((e): e is HTMLElement => e !== null);
    if (!els.length) return;
    // A heading counts as "current" once it passes the top fifth of the screen.
    const visibles = new Set<string>();
    const obs = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) visibles.add(e.target.id);
          else visibles.delete(e.target.id);
        }
        const primero = items.find((i) => visibles.has(i.id));
        if (primero) setActivo(primero.id);
      },
      { rootMargin: "-96px 0px -70% 0px" },
    );
    els.forEach((e) => obs.observe(e));
    return () => obs.disconnect();
  }, [items]);

  // Keep the active chip in view on phones.
  useEffect(() => {
    document.getElementById(`indice-chip-${activo}`)?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
  }, [activo]);

  // `contents` on phones lets the chip bar stick across the whole grid; on desktop the wrapper is the sidebar column.
  return (
    <div className="contents lg:block">
      <nav aria-label={t("En esta página", "On this page")} className="sticky top-16 z-30 -mx-4 min-w-0 mb-6 border-b border-crema-200 bg-crema-100/95 px-4 py-2 backdrop-blur sm:top-20 sm:-mx-6 sm:px-6 lg:hidden">
        <ul className="flex gap-2 overflow-x-auto [scrollbar-width:none]">
          {items.map((i) => (
            <li key={i.id} className="shrink-0">
              <a
                id={`indice-chip-${i.id}`}
                href={`#${i.id}`}
                aria-current={activo === i.id ? "location" : undefined}
                className={cn(
                  "inline-block rounded-pill px-3 py-1.5 text-sm whitespace-nowrap",
                  activo === i.id ? "bg-laguna-800 text-crema-50" : "bg-crema-50 text-ink-700 shadow-[inset_0_0_0_1px_var(--color-crema-300)]",
                )}
              >
                {i.titulo}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <nav aria-label={t("En esta página", "On this page")} className="sticky top-28 hidden lg:block">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-arena-600">{t("En esta página", "On this page")}</p>
        <ul className="mt-3 space-y-0.5 border-l border-crema-300">
          {items.map((i) => (
            <li key={i.id}>
              <a
                href={`#${i.id}`}
                aria-current={activo === i.id ? "location" : undefined}
                className={cn(
                  "-ml-px block border-l-2 py-1.5 pl-4 text-sm leading-snug transition-colors",
                  activo === i.id ? "border-laguna-800 font-medium text-laguna-900" : "border-transparent text-ink-500 hover:text-laguna-800",
                )}
              >
                {i.titulo}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
