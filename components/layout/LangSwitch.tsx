"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { trackAttrs } from "@/lib/analytics";
import { cn } from "@/lib/cn";
import { langFromPath, switchPath, type Lang } from "@/lib/i18n";

const OPCIONES: { lang: Lang; label: string; nombre: string }[] = [
  { lang: "es", label: "ES", nombre: "Español" },
  { lang: "en", label: "EN", nombre: "English" },
];

/**
 * ES | EN pill, always visible in the header. Goes to the same page in the
 * other language and keeps the query string (dates, guests) and the hash.
 */
export function LangSwitch({ solid, className }: { solid: boolean; className?: string }) {
  const pathname = usePathname() ?? "/";
  const router = useRouter();
  const actual = langFromPath(pathname);

  return (
    <div
      role="group"
      aria-label="Idioma / Language"
      className={cn(
        "flex items-center rounded-pill border p-0.5 text-xs font-medium",
        solid ? "border-laguna-900/15" : "border-crema-50/30",
        className,
      )}
    >
      {OPCIONES.map((o) => {
        const activo = o.lang === actual;
        const destino = switchPath(pathname, o.lang);
        return (
          <Link
            key={o.lang}
            href={destino}
            hrefLang={o.lang}
            lang={o.lang}
            aria-label={o.nombre}
            aria-current={activo ? "true" : undefined}
            {...(activo ? {} : trackAttrs("language_switch", { a: o.lang }))}
            onClick={(e) => {
              if (activo || e.metaKey || e.ctrlKey || e.shiftKey) return;
              e.preventDefault();
              router.push(destino + window.location.search + window.location.hash);
            }}
            className={cn(
              "rounded-pill px-2.5 py-1.5 leading-none transition-colors duration-200",
              activo
                ? solid
                  ? "bg-laguna-900 text-crema-50"
                  : "bg-crema-50 text-laguna-900"
                : solid
                  ? "text-laguna-900 hover:bg-laguna-900/8"
                  : "text-crema-50 hover:bg-crema-50/15",
            )}
          >
            {o.label}
          </Link>
        );
      })}
    </div>
  );
}
