/**
 * Retreat types for the filters on /retiros. Keys are stored in
 * content/retiros.json (`categorias`); labels live here in both languages.
 * A type with no retreats yet (e.g. "hombres") is simply not shown.
 */

import type { Lang } from "./i18n";

export const CATEGORIAS = {
  yoga: { es: "Yoga", en: "Yoga" },
  abuela: { es: "Abuela", en: "Ayahuasca (Abuela)" },
  ceremonias: { es: "Ceremonias", en: "Ceremonies" },
  sonido: { es: "Sonido y música", en: "Sound & music" },
  alimentacion: { es: "Alimentación consciente", en: "Mindful food" },
  certificaciones: { es: "Certificaciones", en: "Certifications" },
  mujeres: { es: "Solo mujeres", en: "Women only" },
  hombres: { es: "Solo hombres", en: "Men only" },
  familias: { es: "Familias", en: "Families" },
  bilingue: { es: "En inglés", en: "In English" },
} as const;

export type Categoria = keyof typeof CATEGORIAS;

export const CATEGORIA_KEYS = Object.keys(CATEGORIAS) as Categoria[];

export function isCategoria(v: unknown): v is Categoria {
  return typeof v === "string" && v in CATEGORIAS;
}

export function categoriaLabel(c: Categoria, lang: Lang): string {
  return CATEGORIAS[c][lang];
}

/** Lowercase and without accents, so "sanacion" finds "sanación". */
export function normalizar(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}
