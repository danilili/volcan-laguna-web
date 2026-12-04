import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import type { Lang } from "./i18n";
import type { Categoria } from "./retiro-categorias";

/**
 * Content layer: reads MDX/JSON from `content/` synchronously at render time.
 * Sync reads are deliberate: with Cache Components enabled, uncached async
 * I/O during prerender forces a Suspense boundary; sync fs is simply static.
 *
 * English: `content/en/` holds overlays with the same relative paths (only
 * the text fields plus the translated body). Every getter takes `lang` and
 * merges the overlay on top of the Spanish source; missing files fall back
 * to Spanish.
 */

const CONTENT_DIR = path.join(process.cwd(), "content");

export type Imagen = { src: string; alt: string };
/** Walkthrough video hosted in Vercel Blob (never in the repo). */
export type Video = { src: string; poster: string };
/** House photo; `area` groups the gallery Airbnb-style ("Recámara 1", "Cocina"…), in file order. */
export type FotoCasa = Imagen & { area?: string };

export type Casa = {
  slug: string;
  nombre: string;
  wpId?: number;
  beds24RoomId: number;
  capacidad: number;
  recamaras: number;
  /** Bathrooms; decimals allowed ("2.5"). */
  banos: number;
  /** Nightly rate shown on the site (Fri–Sun reference). The real price always comes from Beds24. */
  precioNoche: number;
  /** Mon–Thu reference rate. Internal: never displayed. */
  precioLunJue: number;
  resumen: string;
  /** Short notice shown on the page (e.g. who counts as a guest). */
  importante?: string;
  imagenPrincipal: string;
  amenidades: string[];
  galeria: FotoCasa[];
  /** Optional walkthrough player hosted in Vercel Blob (Santuario). */
  video?: Video;
  /** Optional walkthrough on YouTube: the video id (Los Mangos, Moringa). */
  youtube?: string;
  /** Parent house for the "para 4" variants (derived). */
  padre?: string;
  body: string;
};

export type HomeSeccion = { titulo: string; texto: string };
export type Home = {
  titulo: string;
  fraseHero: string;
  subtituloHero?: string;
  secciones: Partial<Record<"somos" | "casas" | "laguna" | "retiros" | "alimentos" | "resenas" | "mapa", HomeSeccion>>;
  body: string;
};

export type Pagina = {
  slug: string;
  titulo: string;
  resumen?: string;
  wpId?: number;
  actualizado?: string;
  body: string;
};

export type Retiro = {
  wpId: number;
  slug: string;
  titulo: string;
  estado: "pasado" | "proximo";
  fecha: string;
  fechaInicio: string | null;
  fechaFin: string | null;
  resumen: string;
  /** Retreat types for the /retiros filters (keys of CATEGORIAS). */
  categorias?: Categoria[];
  contenido: string;
  imagenes: Imagen[];
  /** YouTube video id of the retreat (optional). */
  youtube?: string;
  /** Page header photo when the cover (imagenes[0], used on the cards) is a flyer with text. */
  fotoEncabezado?: string;
};

export type ImagenMeta = { alt: string; width: number; height: number };

function readMdx<T extends Record<string, unknown>>(rel: string): { data: T; body: string } | null {
  const file = path.join(CONTENT_DIR, rel);
  if (!fs.existsSync(file)) return null;
  const raw = fs.readFileSync(file, "utf8");
  const { data, content } = matter(raw);
  return { data: data as T, body: content.trim() };
}

/** YAML dates come back as Date objects from gray-matter; keep them as YYYY-MM-DD strings. */
function toDateString(v: unknown): string | undefined {
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === "string") return v.slice(0, 10);
  return undefined;
}

/** English overlay of an MDX file, if it exists. */
function readOverlay<T extends Record<string, unknown>>(rel: string, lang: Lang): { data: Partial<T>; body: string } | null {
  if (lang === "es") return null;
  return readMdx<Partial<T>>(`${lang}/${rel}`);
}

function readJson<T>(rel: string, fallback: T): T {
  const file = path.join(CONTENT_DIR, rel);
  if (!fs.existsSync(file)) return fallback;
  return JSON.parse(fs.readFileSync(file, "utf8")) as T;
}

/* ---------------------------------------------------------------- Casas */

const CASAS_ORDER = ["santuario", "los-mangos", "moringa", "santuario-para-4", "los-mangos-para-4"];

export function getCasas(lang: Lang = "es"): Casa[] {
  const dir = path.join(CONTENT_DIR, "casas");
  if (!fs.existsSync(dir)) return [];
  const casas = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".mdx"))
    .map((f) => {
      const slug = f.replace(/\.mdx$/, "");
      const parsed = readMdx<Omit<Casa, "body">>(`casas/${f}`);
      if (!parsed) return null;
      const d = parsed.data;
      const en = readOverlay<Casa>(`casas/${f}`, lang);
      const fotosEn = new Map((en?.data.galeria ?? []).map((g) => [g.src, g]));
      const casa: Casa = {
        ...d,
        nombre: en?.data.nombre ?? d.nombre,
        resumen: en?.data.resumen ?? d.resumen,
        importante: en?.data.importante ?? d.importante,
        slug: d.slug ?? slug,
        amenidades: d.amenidades ?? [],
        galeria: (d.galeria ?? []).map((g) => ({ ...g, alt: fotosEn.get(g.src)?.alt ?? g.alt, area: fotosEn.get(g.src)?.area ?? g.area })),
        padre: slug.endsWith("-para-4") ? slug.replace(/-para-4$/, "") : undefined,
        body: en?.body || parsed.body,
      };
      return casa;
    })
    .filter((c): c is Casa => c !== null);

  return casas.sort((a, b) => CASAS_ORDER.indexOf(a.slug) - CASAS_ORDER.indexOf(b.slug));
}

export function getCasa(slug: string, lang: Lang = "es"): Casa | null {
  return getCasas(lang).find((c) => c.slug === slug) ?? null;
}

/** The three main houses (no "para 4" variants). */
export function getCasasPrincipales(lang: Lang = "es"): Casa[] {
  return getCasas(lang).filter((c) => !c.padre);
}

/** Variants of a house (e.g. "santuario" → ["santuario-para-4"]). */
export function getVariantes(slug: string, lang: Lang = "es"): Casa[] {
  return getCasas(lang).filter((c) => c.padre === slug);
}

/* ----------------------------------------------------------------- Home */

export function getHome(lang: Lang = "es"): Home {
  const parsed = readMdx<Omit<Home, "body">>("home.mdx");
  const en = readOverlay<Omit<Home, "body">>("home.mdx", lang);
  const secciones = { ...(parsed?.data.secciones ?? {}) };
  for (const [k, v] of Object.entries(en?.data.secciones ?? {})) {
    const key = k as keyof Home["secciones"];
    secciones[key] = { ...secciones[key], ...v } as HomeSeccion;
  }
  return {
    titulo: en?.data.titulo ?? parsed?.data.titulo ?? "Volcán Laguna",
    fraseHero: en?.data.fraseHero ?? parsed?.data.fraseHero ?? (lang === "en" ? "The lake welcomes you" : "La laguna te recibe"),
    subtituloHero: en?.data.subtituloHero ?? parsed?.data.subtituloHero,
    secciones,
    body: en?.body || parsed?.body || "",
  };
}

/* -------------------------------------------------------------- Páginas */

export function getPagina(slug: string, lang: Lang = "es"): Pagina | null {
  const parsed = readMdx<Omit<Pagina, "body" | "slug">>(`${slug}.mdx`);
  if (!parsed) return null;
  const en = readOverlay<Omit<Pagina, "body" | "slug">>(`${slug}.mdx`, lang);
  return {
    slug,
    ...parsed.data,
    titulo: en?.data.titulo ?? parsed.data.titulo,
    resumen: en?.data.resumen ?? parsed.data.resumen,
    actualizado: toDateString(parsed.data.actualizado),
    body: en?.body || parsed.body,
  };
}

export type PaginaSeccion = { titulo: string | null; body: string };

/**
 * Splits an MDX body on its `## ` headings. The text before the first
 * heading comes back with `titulo: null`. Lets a page lay sections out
 * with photos between them without touching the author's text.
 */
export function splitSecciones(body: string): PaginaSeccion[] {
  const parts = body.split(/^## +/m);
  return parts
    .map((part, i) => {
      if (i === 0) return { titulo: null, body: part.trim() };
      const nl = part.indexOf("\n");
      return { titulo: part.slice(0, nl).trim(), body: part.slice(nl + 1).trim() };
    })
    .filter((s) => s.titulo !== null || s.body.length > 0);
}

/* -------------------------------------------------------------- Retiros */

type RetiroEn = Partial<Pick<Retiro, "titulo" | "resumen" | "contenido">> & { imagenes?: Imagen[] };

export function getRetiros(lang: Lang = "es"): Retiro[] {
  const retiros = readJson<Retiro[]>("retiros.json", []);
  if (lang === "es") return retiros;
  const en = readJson<Record<string, RetiroEn>>(`${lang}/retiros.json`, {});
  return retiros.map((r) => {
    const o = en[r.slug];
    if (!o) return r;
    const alts = new Map((o.imagenes ?? []).map((i) => [i.src, i.alt]));
    return {
      ...r,
      titulo: o.titulo ?? r.titulo,
      resumen: o.resumen ?? r.resumen,
      contenido: o.contenido ?? r.contenido,
      imagenes: r.imagenes.map((i) => ({ ...i, alt: alts.get(i.src) ?? i.alt })),
    };
  });
}

export function getRetirosProximos(lang: Lang = "es"): Retiro[] {
  return getRetiros(lang)
    .filter((r) => r.estado === "proximo")
    .sort((a, b) => (a.fechaInicio ?? a.fecha).localeCompare(b.fechaInicio ?? b.fecha));
}

export function getRetirosPasados(lang: Lang = "es"): Retiro[] {
  return getRetiros(lang)
    .filter((r) => r.estado === "pasado")
    .sort((a, b) => (b.fechaInicio ?? b.fecha).localeCompare(a.fechaInicio ?? a.fecha));
}

export function getRetiro(slug: string, lang: Lang = "es"): Retiro | null {
  return getRetiros(lang).find((r) => r.slug === slug) ?? null;
}

/* ------------------------------------------------------------- Imágenes */

let imagenesCache: Record<string, ImagenMeta> | null = null;
let altsEnCache: Record<string, string> | null = null;

function altsEn(): Record<string, string> {
  if (!altsEnCache) altsEnCache = readJson<Record<string, string>>("en/imagenes.json", {});
  return altsEnCache;
}

export function getImagenes(): Record<string, ImagenMeta> {
  if (!imagenesCache) imagenesCache = readJson<Record<string, ImagenMeta>>("imagenes.json", {});
  return imagenesCache;
}

/** Metadata for one image path ("/images/..."). Falls back to 3:2 at 1920 px. */
export function getImagen(src: string, altFallback = "", lang: Lang = "es"): ImagenMeta & { src: string } {
  const meta = getImagenes()[src];
  return {
    src,
    alt: (lang === "en" ? altsEn()[src] : undefined) ?? meta?.alt ?? altFallback,
    width: meta?.width ?? 1920,
    height: meta?.height ?? 1280,
  };
}

/** All images under a public/images folder, e.g. "alimentos". */
export function getImagenesDeCarpeta(folder: string, lang: Lang = "es"): (ImagenMeta & { src: string })[] {
  const prefix = `/images/${folder}/`;
  return Object.entries(getImagenes())
    .filter(([src]) => src.startsWith(prefix) && !src.slice(prefix.length).includes("/"))
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([src, meta]) => ({ src, ...meta, alt: (lang === "en" ? altsEn()[src] : undefined) ?? meta.alt }));
}

/* -------------------------------------------------------------- Reseñas */

export type Resena = { autor: string; texto: string; fecha?: string; estrellas?: number };

/** Google reviews curated by hand in content/resenas.json (TODO: fill with Bea). */
export function getResenas(): Resena[] {
  return readJson<Resena[]>("resenas.json", []);
}
