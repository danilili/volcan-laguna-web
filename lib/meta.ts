import type { Metadata } from "next";
import { localePath } from "./i18n";
import { getLang } from "./i18n-server";

type Texts = { title?: string; description?: string };

/**
 * Page metadata in the current language, with hreflang alternates so Google
 * pairs /casas with /en/casas. `path` is the Spanish (unprefixed) path.
 */
export async function pageMeta(path: string, es: Texts, en: Texts): Promise<Metadata> {
  const lang = await getLang();
  const texts = lang === "en" ? en : es;
  return {
    ...texts,
    alternates: {
      canonical: localePath(lang, path),
      languages: { "es-MX": path, en: localePath("en", path), "x-default": path },
    },
  };
}
