/**
 * Fixed site data. Everything here comes from the project brief (CLAUDE.md).
 * Prices here are *reference* prices ("desde"); the real price always comes from Beds24.
 */

/**
 * Search engines may index the site only when SITE_INDEXABLE=true is set in
 * the Vercel environment (flip it at launch and redeploy). Anything else,
 * including the variable being missing, keeps every page on noindex.
 */
import { makeT, type Lang } from "./i18n";

export const indexable = process.env.SITE_INDEXABLE === "true";

export const site = {
  name: "Volcán Laguna",
  tagline: "Tres casas a la orilla de la Laguna de Santa María del Oro",
  domain: "volcanlaguna.com",
  url: "https://volcanlaguna.com",
  locale: "es-MX",
  phone: "523318485909",
  phoneDisplay: "+52 33 1848 5909",
  email: "volcanlagunamx@gmail.com",
  address: {
    street: "Paseo de la Rivera",
    neighborhood: "La Laguna",
    city: "Santa María del Oro",
    state: "Nayarit",
    stateShort: "Nay.",
    zip: "63865",
    country: "México",
  },
  geo: { lat: 21.3780406, lng: -104.566497 },
  google: { rating: 4.9, reviews: 27 },
  /** How soon Bea answers on WhatsApp, as a full sentence per language. null = not confirmed, nothing is shown. */
  whatsappReply: null as { es: string; en: string } | null,
  checkIn: "13:00",
  checkOut: "15:00",
  minNights: 2,
  minNightsHighSeason: 3,
  beds24: {
    propertyId: 353281,
    rooms: {
      "los-mangos": 728645,
      "los-mangos-para-4": 728648,
      moringa: 728649,
      santuario: 728650,
      "santuario-para-4": 728651,
    },
  },
  social: {
    instagram: "", // TODO: confirm handle with Bea
    facebook: "", // TODO: confirm page with Bea
  },
} as const;

export const whatsappUrl = (text?: string) =>
  `https://wa.me/${site.phone}${text ? `?text=${encodeURIComponent(text)}` : ""}`;

export const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${site.geo.lat},${site.geo.lng}`;
export const mapsDirectionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${site.geo.lat},${site.geo.lng}`;

/** House rules shown on every house page. */
export function getPolicies(lang: Lang = "es"): string[] {
  const t = makeT(lang);
  return [
    t("Sin internet en ninguna casa", "No internet in any of the houses"),
    t("Sin mascotas", "No pets"),
    t("No se fuma dentro", "No smoking indoors"),
    t("Música a volumen moderado y hasta las 12 de la noche", "Music at a moderate volume and only until midnight"),
    t("Estancia mínima 2 noches (3 en Semana Santa y del 23 dic al 10 ene)", "2-night minimum stay (3 nights during Easter week and from Dec 23 to Jan 10)"),
  ];
}

/** Bea's words on the no-Wi-Fi choice; shown next to "No internet" everywhere. */
export function getWifiNote(lang: Lang = "es"): string {
  return makeT(lang)(
    "Elegimos no ofrecer Wi-Fi: desconectarnos de las pantallas para reconectar entre nosotros.",
    "We chose not to offer Wi-Fi: unplugging from screens to reconnect with each other.",
  );
}

export const nav = [
  { href: "/casas", label: { es: "Casas", en: "Houses" } },
  { href: "/retiros", label: { es: "Retiros", en: "Retreats" } },
  { href: "/la-laguna", label: { es: "La laguna", en: "The lake" } },
] as const;

/** Absolute origin of this deployment, for URLs other services send people back to. */
export function siteOrigin(): string {
  if (process.env.VERCEL_ENV === "production") return site.url;
  const preview = process.env.VERCEL_BRANCH_URL || process.env.VERCEL_URL;
  return preview ? `https://${preview}` : `http://localhost:${process.env.PORT || 3000}`;
}
