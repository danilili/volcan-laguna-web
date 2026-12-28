import type { Metadata } from "next";
import { localePath } from "./i18n";
import { getLang } from "./i18n-server";
import { site } from "./site";

type Texts = { title?: string; description?: string };

/**
 * Page metadata in the current language, with hreflang alternates so Google
 * pairs /casas with /en/casas. `ruta` is the Spanish (unprefixed) path.
 */
export async function pageMeta(ruta: string, es: Texts, en: Texts): Promise<Metadata> {
  const lang = await getLang();
  const texts = lang === "en" ? en : es;
  return {
    ...texts,
    alternates: {
      canonical: localePath(lang, ruta),
      languages: { "es-MX": ruta, en: localePath("en", ruta), "x-default": ruta },
    },
  };
}

/**
 * Link preview (WhatsApp, Facebook, X) of a retreat page: the 1200x630 image
 * made by scripts/render-og.ts on every build. A page's `openGraph` replaces the layout's, so the
 * site fields are repeated here.
 */
export async function retiroPreview(nombre: string, alt: string): Promise<Pick<Metadata, "openGraph" | "twitter">> {
  const lang = await getLang();
  const images = [{ url: `/og/retiros/${nombre}.jpg`, width: 1200, height: 630, type: "image/jpeg", alt }];
  return {
    openGraph: {
      type: "website",
      locale: lang === "en" ? "en_US" : "es_MX",
      alternateLocale: lang === "en" ? "es_MX" : "en_US",
      siteName: site.name,
      images,
    },
    twitter: { card: "summary_large_image", images },
  };
}
