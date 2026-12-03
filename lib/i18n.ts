/**
 * Two languages: Spanish (default, no URL prefix) and English (/en/…).
 * proxy.ts rewrites unprefixed URLs to /es internally, so every route lives
 * under app/[lang]. Safe to import from client components.
 */

export const LANGS = ["es", "en"] as const;
export type Lang = (typeof LANGS)[number];
export const DEFAULT_LANG: Lang = "es";

export function isLang(v: unknown): v is Lang {
  return typeof v === "string" && (LANGS as readonly string[]).includes(v);
}

/** Path for `lang`: "/casas" → "/en/casas" in English, unchanged in Spanish. */
export function localePath(lang: Lang, path: string): string {
  if (lang === DEFAULT_LANG || !path.startsWith("/") || path.startsWith("/en/") || path === "/en") return path;
  return path === "/" ? "/en" : `/en${path}`;
}

/** The same page in the other language, from a browser pathname. */
export function switchPath(pathname: string, to: Lang): string {
  const base = pathname === "/en" ? "/" : pathname.startsWith("/en/") ? pathname.slice(3) : pathname;
  return localePath(to, base);
}

/** Language of a browser pathname (client side). */
export function langFromPath(pathname: string | null): Lang {
  return pathname === "/en" || pathname?.startsWith("/en/") ? "en" : "es";
}

/** Intl locale for dates and money. */
export const INTL: Record<Lang, string> = { es: "es-MX", en: "en-US" };

export type T = (es: string, en: string) => string;
export const makeT = (lang: Lang): T => (es, en) => (lang === "en" ? en : es);
