import type { MetadataRoute } from "next";
import { getCasas, getRetiros } from "@/lib/content";
import { localePath } from "@/lib/i18n";
import { site } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const url = (path: string) => `${site.url}${path}`;
  const fijas = ["", "/casas", "/retiros", "/organiza-tu-retiro", "/la-laguna", "/detox-digital", "/reservar", "/contacto", "/legal/privacidad", "/legal/terminos"];
  const paginas = [
    ...fijas.map((p) => ({ path: p || "/", priority: p === "" ? 1 : 0.7 })),
    ...getCasas().map((c) => ({ path: `/casas/${c.slug}`, priority: 0.9 })),
    ...getRetiros().map((r) => ({ path: `/retiros/${r.slug}`, priority: 0.6 })),
  ];
  // Each page in Spanish and English, each pointing at the other (hreflang).
  return paginas.flatMap(({ path, priority }) => {
    const languages = { "es-MX": url(path), en: url(localePath("en", path)) };
    return [
      { url: languages["es-MX"], priority, alternates: { languages } },
      { url: languages.en, priority: Math.max(0.5, priority - 0.1), alternates: { languages } },
    ];
  });
}
