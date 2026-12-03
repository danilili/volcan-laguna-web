import { notFound } from "next/navigation";
import { lang as rootLang } from "next/root-params";
import { isLang, localePath, makeT, type Lang } from "./i18n";

/** Current language in Server Components (from the [lang] root segment). */
export async function getLang(): Promise<Lang> {
  const l = await rootLang();
  if (!isLang(l)) notFound();
  return l;
}

/** `t(es, en)` picks the string, `href(path)` adds /en when needed. */
export async function getI18n() {
  const lang = await getLang();
  return { lang, t: makeT(lang), href: (path: string) => localePath(lang, path) };
}
