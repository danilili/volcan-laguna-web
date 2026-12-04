"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { track } from "@/lib/analytics";
import { cn } from "@/lib/cn";
import { CATEGORIA_KEYS, categoriaLabel, isCategoria, normalizar, type Categoria } from "@/lib/retiro-categorias";
import { useI18n } from "@/lib/use-lang";

/** One retreat card, already resolved on the server (language, photo, date text). */
export type RetiroItem = {
  slug: string;
  href: string;
  titulo: string;
  resumen: string;
  /** Formatted date range, or null when the retreat has no exact dates. */
  fecha: string | null;
  proximo: boolean;
  foto: { src: string; alt: string };
  categorias: Categoria[];
  /** Normalized text the search box matches against (title, summary, body, types). */
  busqueda: string;
};

type Cuando = "todos" | "proximos" | "pasados";
const CUANDO: Cuando[] = ["todos", "proximos", "pasados"];

/**
 * Search box + "when" switch + type chips over the retreat cards. Filters run
 * in the browser (a dozen retreats); the state is mirrored in the URL
 * (?cuando=&tipo=&q=) so a filtered list can be shared. Read the URL with
 * RetirosExplorerConUrl (inside Suspense); this one starts from `inicial`.
 */
export type FiltrosRetiros = { q: string; cuando: Cuando; tipo: Categoria | null };
export const SIN_FILTROS: FiltrosRetiros = { q: "", cuando: "todos", tipo: null };

/** Filters from the URL (?cuando=&tipo=&q=), for shared links. */
export function filtrosDesdeUrl(p: { get(k: string): string | null }): FiltrosRetiros {
  const c = p.get("cuando");
  const tp = p.get("tipo");
  return {
    q: p.get("q") ?? "",
    cuando: c === "proximos" || c === "pasados" ? c : "todos",
    tipo: isCategoria(tp) ? tp : null,
  };
}

export function RetirosExplorer({ items, inicial = SIN_FILTROS }: { items: RetiroItem[]; inicial?: FiltrosRetiros }) {
  const { lang, t, href } = useI18n();
  const [f, setF] = useState<FiltrosRetiros>(inicial);
  const { q, cuando, tipo } = f;

  // Every change goes to the URL too (no navigation), so the view can be shared.
  const cambiar = (parcial: Partial<FiltrosRetiros>) => {
    const next = { ...f, ...parcial };
    setF(next);
    const url = new URL(window.location.href);
    const set = (k: string, v: string | null) => (v ? url.searchParams.set(k, v) : url.searchParams.delete(k));
    set("cuando", next.cuando === "todos" ? null : next.cuando);
    set("tipo", next.tipo);
    set("q", next.q.trim() || null);
    window.history.replaceState(window.history.state, "", url);
  };
  const setQ = (v: string) => cambiar({ q: v });
  const setCuando = (v: Cuando) => cambiar({ cuando: v });
  const setTipo = (v: Categoria | null) => cambiar({ tipo: v });

  // One analytics event per settled filter state (the typed text is not sent).
  useEffect(() => {
    if (cuando === "todos" && !tipo && !q.trim()) return;
    const id = setTimeout(() => track("filter_retreats", { cuando, tipo: tipo ?? "todos", con_busqueda: Boolean(q.trim()) }), 1200);
    return () => clearTimeout(id);
  }, [q, cuando, tipo]);

  const conteo = useMemo(() => {
    const m = new Map<Categoria, number>();
    for (const it of items) for (const c of it.categorias) m.set(c, (m.get(c) ?? 0) + 1);
    return m;
  }, [items]);
  const tipos = CATEGORIA_KEYS.filter((c) => conteo.has(c));

  const palabras = normalizar(q).split(/\s+/).filter(Boolean);
  const visibles = items.filter(
    (it) =>
      (cuando === "todos" || (cuando === "proximos") === it.proximo) &&
      (!tipo || it.categorias.includes(tipo)) &&
      palabras.every((w) => it.busqueda.includes(w)),
  );
  const proximos = visibles.filter((it) => it.proximo);
  const pasados = visibles.filter((it) => !it.proximo);
  const hayFiltros = cuando !== "todos" || tipo !== null || palabras.length > 0;
  const limpiar = () => cambiar(SIN_FILTROS);

  const etiquetaCuando = (c: Cuando) => {
    const n = c === "todos" ? items.length : items.filter((it) => (c === "proximos") === it.proximo).length;
    const nombre = { todos: t("Todos", "All"), proximos: t("Próximos", "Upcoming"), pasados: t("Pasados", "Past") }[c];
    return { nombre, n };
  };

  return (
    <div>
      <div className="space-y-4">
        <label className="relative block">
          <span className="sr-only">{t("Buscar retiros", "Search retreats")}</span>
          <Icon name="buscar" size={20} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-ink-500" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t("Nombre, maestro o actividad", "Name, teacher or activity")}
            className="w-full rounded-pill border border-laguna-900/15 bg-crema-50 py-3 pr-11 pl-11 text-base text-laguna-900 placeholder:text-ink-500 focus:border-laguna-700 focus:outline-none"
          />
          {q ? (
            <button
              type="button"
              onClick={() => setQ("")}
              aria-label={t("Borrar búsqueda", "Clear search")}
              className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full p-1.5 text-ink-500 hover:bg-laguna-900/8"
            >
              <Icon name="cerrar" size={16} />
            </button>
          ) : null}
        </label>

        <div role="group" aria-label={t("Cuándo", "When")} className="inline-flex rounded-pill border border-laguna-900/15 bg-crema-50 p-1">
          {CUANDO.map((c) => {
            const { nombre, n } = etiquetaCuando(c);
            return (
              <button
                key={c}
                type="button"
                aria-pressed={cuando === c}
                onClick={() => setCuando(c)}
                className={cn(
                  "rounded-pill px-3.5 py-1.5 text-sm transition-colors duration-200",
                  cuando === c ? "bg-laguna-900 text-crema-50" : "text-laguna-900 hover:bg-laguna-900/8",
                )}
              >
                {nombre} <span className={cn("tabular-nums", cuando === c ? "text-crema-50/70" : "text-ink-500")}>{n}</span>
              </button>
            );
          })}
        </div>

        <div role="group" aria-label={t("Tipo de retiro", "Type of retreat")} className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
          {tipos.map((c) => {
            const activo = tipo === c;
            return (
              <button
                key={c}
                type="button"
                aria-pressed={activo}
                onClick={() => setTipo(activo ? null : c)}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-pill border px-3.5 py-1.5 text-sm transition-colors duration-200",
                  activo ? "border-arena-600 bg-arena-500 text-laguna-900" : "border-laguna-900/15 text-laguna-900 hover:border-laguna-900/40",
                )}
              >
                {activo ? <Icon name="check" size={14} /> : null}
                {categoriaLabel(c, lang)}
                <span className="tabular-nums text-ink-500">{conteo.get(c)}</span>
              </button>
            );
          })}
        </div>
      </div>

      <p aria-live="polite" className="mt-5 text-sm text-ink-500">
        {hayFiltros
          ? t(`${visibles.length} de ${items.length} retiros`, `${visibles.length} of ${items.length} retreats`)
          : t(`${items.length} retiros`, `${items.length} retreats`)}
        {hayFiltros ? (
          <>
            {" · "}
            <button type="button" onClick={limpiar} className="font-medium text-laguna-700 underline underline-offset-2">
              {t("Quitar filtros", "Clear filters")}
            </button>
          </>
        ) : null}
      </p>

      {visibles.length === 0 ? (
        <div className="mt-8 rounded-card bg-crema-50 p-6 text-center shadow-card">
          <p className="font-display text-xl text-laguna-900">{t("No encontramos retiros con esos filtros", "No retreats match those filters")}</p>
          <p className="mt-2 text-ink-500">
            {t("Prueba con otra palabra, o cuéntanos qué retiro te gustaría crear aquí.", "Try another word, or tell us about the retreat you'd like to hold here.")}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Button type="button" variant="secondary" onClick={limpiar}>
              {t("Ver todos", "See all")}
            </Button>
            <Button href={`${href("/organiza-tu-retiro")}#cotizar`}>{t("Cotiza tu retiro", "Get a quote")}</Button>
          </div>
        </div>
      ) : null}

      <Grupo titulo={t("Próximos retiros", "Upcoming retreats")} items={proximos} lang={lang} />
      <Grupo titulo={t("Retiros que ya pasaron por aquí", "Retreats we've hosted")} items={pasados} lang={lang} />
    </div>
  );
}

function Grupo({ titulo, items, lang }: { titulo: string; items: RetiroItem[]; lang: "es" | "en" }) {
  if (!items.length) return null;
  return (
    <section className="mt-10">
      <h2 className="text-h3 font-display text-laguna-900">
        {titulo} <span className="text-base text-ink-500 tabular-nums">· {items.length}</span>
      </h2>
      <ul className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((r) => (
          <li key={r.slug}>
            <Link
              href={r.href}
              className="group flex h-full flex-col overflow-hidden rounded-card bg-crema-50 shadow-card transition-transform duration-200 hover:-translate-y-0.5"
            >
              <span className="relative block aspect-[4/3] overflow-hidden">
                <Image
                  src={r.foto.src}
                  alt={r.foto.alt}
                  fill
                  sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 100vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
                {r.proximo ? (
                  <span className="absolute top-3 left-3 rounded-pill bg-crema-50/92 px-2.5 py-1 text-xs font-medium text-laguna-900 backdrop-blur-sm">
                    {lang === "en" ? "Upcoming" : "Próximo"}
                  </span>
                ) : null}
              </span>
              <span className="flex flex-1 flex-col p-4 sm:p-5">
                {r.fecha ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.14em] text-arena-600">
                    <Icon name="calendario" size={14} /> {r.fecha}
                  </span>
                ) : null}
                <span className="mt-1 font-display text-xl leading-tight text-laguna-900">{r.titulo}</span>
                <span className="mt-2 line-clamp-2 text-sm text-ink-500">{r.resumen}</span>
                {r.categorias.length ? (
                  <span className="mt-3 flex flex-wrap gap-1.5">
                    {r.categorias.slice(0, 3).map((c) => (
                      <span key={c} className="rounded-pill bg-laguna-100 px-2 py-0.5 text-xs text-laguna-800">
                        {categoriaLabel(c, lang)}
                      </span>
                    ))}
                  </span>
                ) : null}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
