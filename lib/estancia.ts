/**
 * What a guest needs to know before the trip: arrival with Rox, what the
 * property has, the drive from town and the cancellation policy. One source
 * for the house pages, the checkout, /contacto and the terms.
 */

/** Same rules as Airbnb's "Strict" policy, applied to whatever the guest has paid. */
export const cancelacion = {
  nombre: "Política de cancelación estricta",
  resumen: "La misma política estricta que usamos en Airbnb, aplicada a lo que hayas pagado.",
  reglas: [
    { cuando: "En las 48 h siguientes a reservar, si faltan 14 días o más para tu llegada", reembolso: "Reembolso del 100 %" },
    { cuando: "7 días o más antes de tu llegada", reembolso: "Reembolso del 50 %" },
    { cuando: "Menos de 7 días antes de tu llegada, o si no llegas", reembolso: "Sin reembolso" },
  ],
} as const;

export const llegada = {
  titulo: "Rox te recibe",
  texto: "Rox te recibe en persona a tu llegada, te entrega las llaves y te muestra la casa. Al irte, le devuelves las llaves a Rox.",
  nota: "Unos días antes te escribimos por WhatsApp para acordar la hora y mandarte la ubicación.",
} as const;

export const enLaCasa = [
  { icon: "muelle", titulo: "Muelle propio", texto: "Acceso directo al agua desde el terreno." },
  { icon: "estacionamiento", titulo: "Estacionamiento privado", texto: "Dentro del terreno y sin costo." },
  { icon: "laguna", titulo: "Buen clima todo el año", texto: "Días templados y agua tibia; en diciembre y enero refresca de noche." },
] as const;

/** Drive from the town of Santa María del Oro (OSRM, rendered into public/images/mapa/croquis.jpg). */
export const desdeElPueblo = {
  km: 12,
  minutos: 20,
  pasos: [
    "Desde el centro de Santa María del Oro, toma la Av. Benito Juárez Norte hacia la laguna.",
    "La carretera baja con curvas unos 9 km hasta la orilla de la laguna.",
    "Rodea la laguna por la orilla este hasta Paseo de la Rivera; Volcán Laguna está en la orilla norte.",
  ],
} as const;
