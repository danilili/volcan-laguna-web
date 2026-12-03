"use client";

import { usePathname } from "next/navigation";
import { langFromPath, localePath, makeT } from "./i18n";

/** Language in Client Components, from the URL (/en/… is English). */
export function useI18n() {
  const lang = langFromPath(usePathname());
  return { lang, t: makeT(lang), href: (path: string) => localePath(lang, path) };
}
