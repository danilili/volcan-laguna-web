import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/cn";
import { plural } from "@/lib/format";
import { makeT, type Lang } from "@/lib/i18n";

type Props = {
  capacidad: number;
  recamaras: number;
  banos?: number;
  size?: 16 | 18;
  className?: string;
  /** Works in client components too, so the language comes in as a prop. */
  lang?: Lang;
};

/** Guests · bedrooms · bathrooms, each with its icon and label. Shared by cards and tiles. */
export function CasaDatos({ capacidad, recamaras, banos, size = 18, className, lang = "es" }: Props) {
  const t = makeT(lang);
  const datos = [
    { icon: "personas" as const, label: t(`Hasta ${capacidad}`, `Up to ${capacidad}`) },
    { icon: "recamara" as const, label: plural(recamaras, t("recámara", "bedroom"), t("recámaras", "bedrooms"), lang) },
    ...(banos ? [{ icon: "bano" as const, label: plural(banos, t("baño", "bathroom"), t("baños", "bathrooms"), lang) }] : []),
  ];
  return (
    <span className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-700", className)}>
      {datos.map((d) => (
        <span key={d.icon} className="inline-flex items-center gap-1 whitespace-nowrap">
          <Icon name={d.icon} size={size} className="text-selva-600" /> {d.label}
        </span>
      ))}
    </span>
  );
}
