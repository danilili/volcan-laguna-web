import { INTL, type Lang } from "./i18n";

const mxn = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
  maximumFractionDigits: 0,
});

/** "$11,250" style, no decimals. */
export function formatMXN(amount: number): string {
  return mxn.format(amount).replace(/\s?MXN/, "");
}

/** "11,250" without currency symbol. */
export function formatNumber(n: number, lang: Lang = "es"): string {
  return new Intl.NumberFormat(INTL[lang]).format(n);
}

/** "12 de junio de 2026" / "June 12, 2026" from an ISO date (date-only, no timezone drift). */
export function formatDateLong(iso: string, lang: Lang = "es"): string {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return new Intl.DateTimeFormat(INTL[lang], {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

/** "12–15 jun 2026" / "Jun 12–15, 2026" style range. */
export function formatDateRange(startIso: string, endIso?: string | null, lang: Lang = "es"): string {
  const fmt = (iso: string, opts: Intl.DateTimeFormatOptions) => {
    const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
    return new Intl.DateTimeFormat(INTL[lang], { ...opts, timeZone: "UTC" }).format(
      new Date(Date.UTC(y, m - 1, d)),
    );
  };
  if (!endIso || endIso === startIso) {
    return fmt(startIso, { day: "numeric", month: "short", year: "numeric" });
  }
  const sameMonth = startIso.slice(0, 7) === endIso.slice(0, 7);
  if (lang === "en") {
    // English puts the month first: "Jun 12–15, 2026" / "Dec 28, 2026–Jan 2, 2027".
    const sameYear = startIso.slice(0, 4) === endIso.slice(0, 4);
    const start = fmt(startIso, sameYear ? { day: "numeric", month: "short" } : { day: "numeric", month: "short", year: "numeric" });
    // Intl has no "day + year" pattern without a month (it prints "2027 (day: 12)"), so build it by hand.
    const end = sameMonth ? `${Number(endIso.slice(8, 10))}, ${endIso.slice(0, 4)}` : fmt(endIso, { day: "numeric", month: "short", year: "numeric" });
    return `${start}–${end}`;
  }
  const start = sameMonth
    ? fmt(startIso, { day: "numeric" })
    : fmt(startIso, { day: "numeric", month: "short" });
  const end = fmt(endIso, { day: "numeric", month: "short", year: "numeric" });
  return `${start}–${end}`;
}

/** "del 27 al 30 de diciembre de 2026" / "from December 27 to 30, 2026": a stay inside a sentence. */
export function formatStay(a: string, b: string, lang: Lang = "es"): string {
  const parts = (iso: string) => {
    const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
    return { y, m, d, mes: new Intl.DateTimeFormat(INTL[lang], { month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, d))) };
  };
  const [i, f] = [parts(a), parts(b)];
  const mismoAnio = i.y === f.y;
  const mismoMes = mismoAnio && i.m === f.m;
  if (lang === "en") return `from ${i.mes} ${i.d}${mismoAnio ? "" : `, ${i.y}`} to ${mismoMes ? "" : `${f.mes} `}${f.d}, ${f.y}`;
  return `del ${i.d}${mismoMes ? "" : ` de ${i.mes}`}${mismoAnio ? "" : ` de ${i.y}`} al ${f.d} de ${f.mes} de ${f.y}`;
}

/** "1 baño" / "2.5 baños" — pluralises on anything that is not exactly 1. */
export function plural(n: number, singular: string, pluralForm: string, lang: Lang = "es"): string {
  return `${formatNumber(n, lang)} ${n === 1 ? singular : pluralForm}`;
}

/** URL-safe id for a heading: "Reserva y forma de pago" → "reserva-y-forma-de-pago". */
export function slugTitulo(titulo: string): string {
  return titulo
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
