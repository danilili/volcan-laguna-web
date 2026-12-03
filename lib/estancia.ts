/**
 * What a guest needs to know before the trip: arrival with Rox, what the
 * property has, the drive from town and the cancellation policy. One source
 * for the house pages, the checkout, /contacto and the terms.
 */

import { makeT, type Lang } from "./i18n";

/** Same rules as Airbnb's "Strict" policy, applied to whatever the guest has paid. */
export function getCancelacion(lang: Lang = "es") {
  const t = makeT(lang);
  return {
    nombre: t("Política de cancelación estricta", "Strict cancellation policy"),
    resumen: t("La misma política estricta que usamos en Airbnb, aplicada a lo que hayas pagado.", "The same strict policy we use on Airbnb, applied to whatever you have paid."),
    reglas: [
      {
        cuando: t("En las 48 h siguientes a reservar, si faltan 14 días o más para tu llegada", "Within 48 hours of booking, if check-in is at least 14 days away"),
        reembolso: t("Reembolso del 100 %", "Full refund"),
      },
      { cuando: t("7 días o más antes de tu llegada", "At least 7 days before check-in"), reembolso: t("Reembolso del 50 %", "50% refund") },
      { cuando: t("Menos de 7 días antes de tu llegada, o si no llegas", "Less than 7 days before check-in, or if you don't show up"), reembolso: t("Sin reembolso", "No refund") },
    ],
  };
}

export function getLlegada(lang: Lang = "es") {
  const t = makeT(lang);
  return {
    titulo: t("Rox te recibe", "Rox welcomes you"),
    texto: t(
      "Rox te recibe en persona a tu llegada, te entrega las llaves y te muestra la casa. Al irte, le devuelves las llaves a Rox.",
      "Rox meets you in person when you arrive, hands you the keys and shows you around the house. When you leave, you give the keys back to Rox.",
    ),
    nota: t(
      "Unos días antes te escribimos por WhatsApp para acordar la hora y mandarte la ubicación.",
      "A few days before, we'll message you on WhatsApp to agree on a time and send you the location.",
    ),
  };
}

export function getEnLaCasa(lang: Lang = "es") {
  const t = makeT(lang);
  return [
    { icon: "muelle", titulo: t("Muelle propio", "Private dock"), texto: t("Acceso directo al agua desde el terreno.", "Direct access to the water from the property.") },
    { icon: "estacionamiento", titulo: t("Estacionamiento privado", "Private parking"), texto: t("Dentro del terreno y sin costo.", "On the property, free of charge.") },
    {
      icon: "laguna",
      titulo: t("Buen clima todo el año", "Mild weather all year"),
      texto: t("Días templados y agua tibia; en diciembre y enero refresca de noche.", "Warm days and warm water; nights get cool in December and January."),
    },
  ] as const;
}

/** Drive from the town of Santa María del Oro (OSRM, rendered into public/images/mapa/croquis.jpg). */
export function getDesdeElPueblo(lang: Lang = "es") {
  const t = makeT(lang);
  return {
    km: 12,
    minutos: 20,
    pasos: [
      t(
        "Desde el centro de Santa María del Oro, toma la Av. Benito Juárez Norte hacia la laguna.",
        "From the center of Santa María del Oro, take Av. Benito Juárez Norte toward the lake.",
      ),
      t("La carretera baja con curvas unos 9 km hasta la orilla de la laguna.", "The road winds down for about 9 km to the lakeshore."),
      t(
        "Rodea la laguna por la orilla este hasta Paseo de la Rivera; Volcán Laguna está en la orilla norte.",
        "Follow the east shore around to Paseo de la Rivera; Volcán Laguna is on the north shore.",
      ),
    ],
  };
}
