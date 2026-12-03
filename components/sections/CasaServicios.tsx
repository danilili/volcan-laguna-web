import { Icon, type IconName } from "@/components/ui/Icon";
import type { Casa } from "@/lib/content";
import type { T } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n-server";

type Item = { icon: IconName; label: string };

/** What every stay includes; jacuzzi and fireplace are added from the house's amenities. */
const getIncluido = (t: T): Item[] => [
  { icon: "muelle", label: t("Muelle y acceso al lago", "Dock and lake access") },
  { icon: "kayak", label: "Kayak" },
  { icon: "paddleboard", label: "Paddleboard" },
  { icon: "limpieza", label: t("Servicio de limpieza", "Cleaning service") },
  { icon: "cocina", label: t("Cocina equipada", "Equipped kitchen") },
  { icon: "jardin", label: t("Jardín y terraza", "Garden and terrace") },
  { icon: "estacionamiento", label: t("Estacionamiento", "Parking") },
];

/** Services booked separately (at reservation time or by WhatsApp). */
const getConCosto = (t: T): Item[] => [
  { icon: "masaje", label: t("Masajes", "Massages") },
  { icon: "temazcal", label: "Temazcal" },
  { icon: "lancha", label: t("Paseo en lancha", "Boat ride") },
  { icon: "cascada", label: t("Tour a las cascadas en el ecoparque Arcadia", "Waterfall tour at Arcadia eco-park") },
];

/** First line of "Incluido": what part of the property the stay covers. */
function casaLabel(casa: Casa, t: T): string {
  if (casa.padre) return t("La casa para ustedes, con 2 recámaras abiertas", "The house to yourselves, with 2 bedrooms open");
  if (casa.slug === "moringa") return t("La casita completa, con jardín propio", "The whole cottage, with its own garden");
  return t("Casa y terreno completos", "The whole house and grounds");
}

function Lista({ titulo, items, nota }: { titulo: string; items: Item[]; nota?: string }) {
  return (
    <div>
      <h2 className="font-display text-xl text-laguna-900">{titulo}</h2>
      <ul className="mt-3 grid grid-cols-1 gap-x-6 gap-y-2.5 sm:grid-cols-2">
        {items.map((it) => (
          <li key={it.label} className="flex items-start gap-2.5 text-sm text-ink-700">
            <Icon name={it.icon} size={22} className="mt-px text-selva-600" />
            <span>{it.label}</span>
          </li>
        ))}
      </ul>
      {nota ? <p className="mt-3 text-xs text-ink-500">{nota}</p> : null}
    </div>
  );
}

/** "Incluido" and "Con costo extra" blocks for a house page. */
export async function CasaServicios({ casa }: { casa: Casa }) {
  const { t } = await getI18n();
  const incluido: Item[] = [{ icon: "casa", label: casaLabel(casa, t) }, ...getIncluido(t)];
  if (casa.amenidades.includes("jacuzzi")) incluido.splice(2, 0, { icon: "jacuzzi", label: t("Jacuzzi", "Hot tub") });
  if (casa.amenidades.includes("chimenea")) incluido.push({ icon: "chimenea", label: t("Chimenea", "Fireplace") });

  return (
    <div className="mt-8 grid gap-8 rounded-card bg-crema-50 p-5 shadow-card sm:p-6 lg:grid-cols-2 lg:gap-10">
      <Lista titulo={t("Incluido", "Included")} items={incluido} />
      <Lista
        titulo={t("Con costo extra", "At extra cost")}
        items={getConCosto(t)}
        nota={t("Se contratan al reservar o por WhatsApp.", "Book them when you reserve or on WhatsApp.")}
      />
    </div>
  );
}
