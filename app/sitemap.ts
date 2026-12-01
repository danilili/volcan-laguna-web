import type { MetadataRoute } from "next";
import { getCasas, getRetiros } from "@/lib/content";
import { site } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const url = (path: string) => `${site.url}${path}`;
  const fijas = ["", "/casas", "/retiros", "/organiza-tu-retiro", "/la-laguna", "/reservar", "/contacto", "/legal/privacidad", "/legal/terminos"];
  return [
    ...fijas.map((p) => ({ url: url(p || "/"), priority: p === "" ? 1 : 0.7 })),
    ...getCasas().map((c) => ({ url: url(`/casas/${c.slug}`), priority: 0.9 })),
    ...getRetiros().map((r) => ({ url: url(`/retiros/${r.slug}`), priority: 0.6 })),
  ];
}
