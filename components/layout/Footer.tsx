import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { getI18n } from "@/lib/i18n-server";
import { getWifiNote, mapsUrl, nav, site, whatsappUrl } from "@/lib/site";
import { Year } from "./Year";

const links = [
  ...nav,
  { href: "/organiza-tu-retiro", label: { es: "Organiza tu retiro", en: "Host your retreat" } },
  { href: "/detox-digital", label: { es: "Detox digital", en: "Digital detox" } },
  { href: "/contacto", label: { es: "Contacto", en: "Contact" } },
] as const;

export async function Footer() {
  const { lang, t, href } = await getI18n();
  const a = site.address;
  return (
    <footer className="bg-laguna-950 text-crema-50">
      <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-4 lg:px-8">
        {/* Brand */}
        <div className="max-w-xs">
          <Link href={href("/")} className="inline-flex items-center gap-3" aria-label={t(`${site.name}, inicio`, `${site.name}, home`)}>
            <Image src="/brand/vl-emblema-blanco.png" alt="" width={44} height={44} />
            <span className="font-display text-2xl leading-none tracking-tight">
              Volcán <span className="font-light">Laguna</span>
            </span>
          </Link>
          <p className="mt-4 text-sm leading-relaxed text-laguna-300">{t(site.tagline, "Three houses on the shore of the Santa María del Oro lake")}, Nayarit.</p>
          <p className="mt-3 inline-flex items-center gap-1.5 text-sm text-crema-50">
            <Icon name="google" size={16} />
            <span className="font-medium">{site.google.rating}</span>
            <span className="text-laguna-300">· {site.google.reviews} {t("reseñas en Google", "Google reviews")}</span>
          </p>
        </div>

        {/* Contact */}
        <div>
          <h2 className="font-sans text-xs font-medium uppercase tracking-[0.18em] text-arena-500">{t("Contacto", "Contact")}</h2>
          <ul className="mt-4 space-y-3 text-sm">
            <li>
              <a href={whatsappUrl()} target="_blank" rel="noopener noreferrer" className="inline-flex items-start gap-2 hover:text-arena-300">
                <Icon name="whatsapp" size={18} className="mt-0.5 text-arena-500" />
                <span>WhatsApp {site.phoneDisplay}</span>
              </a>
            </li>
            <li>
              <a href={`tel:+${site.phone}`} className="inline-flex items-start gap-2 hover:text-arena-300">
                <Icon name="telefono" size={18} className="mt-0.5 text-arena-500" />
                <span>{site.phoneDisplay}</span>
              </a>
            </li>
            <li>
              <a href={`mailto:${site.email}`} className="inline-flex items-start gap-2 break-all hover:text-arena-300">
                <Icon name="correo" size={18} className="mt-0.5 text-arena-500" />
                <span>{site.email}</span>
              </a>
            </li>
            <li>
              <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-start gap-2 hover:text-arena-300">
                <Icon name="ubicacion" size={18} className="mt-0.5 text-arena-500" />
                <address className="not-italic">
                  {a.street}, {a.neighborhood}
                  <br />
                  {a.city}, {a.stateShort}, C.P. {a.zip}
                </address>
              </a>
            </li>
          </ul>
        </div>

        {/* Stay info */}
        <div>
          <h2 className="font-sans text-xs font-medium uppercase tracking-[0.18em] text-arena-500">{t("Tu estancia", "Your stay")}</h2>
          <ul className="mt-4 space-y-3 text-sm text-crema-50/90">
            <li className="flex items-start gap-2">
              <Icon name="reloj" size={18} className="mt-0.5 text-arena-500" />
              <span>
                {t(`Entrada ${site.checkIn} · Salida ${site.checkOut}`, `Check-in ${site.checkIn} · Check-out ${site.checkOut}`)}
              </span>
            </li>
            <li className="flex items-start gap-2">
              <Icon name="calendario" size={18} className="mt-0.5 text-arena-500" />
              <span>
                {t(
                  `Estancia mínima ${site.minNights} noches (${site.minNightsHighSeason} en temporada alta)`,
                  `${site.minNights}-night minimum stay (${site.minNightsHighSeason} in high season)`,
                )}
              </span>
            </li>
            <li className="flex items-start gap-2">
              <Icon name="sinInternet" size={18} className="mt-0.5 text-arena-500" />
              <span>
                {t("Sin internet.", "No internet.")} <span className="text-laguna-300">{getWifiNote(lang)}</span>{" "}
                <Link href={href("/detox-digital")} className="text-arena-500 underline underline-offset-2">
                  {t("Detox digital", "Digital detox")}
                </Link>
              </span>
            </li>
            <li className="flex items-start gap-2">
              <Icon name="musica" size={18} className="mt-0.5 text-arena-500" />
              <span>{t("Música a volumen moderado y hasta las 12 de la noche", "Music at a moderate volume and only until midnight")}</span>
            </li>
            <li className="flex items-start gap-2">
              <Icon name="check" size={18} className="mt-0.5 text-arena-500" />
              <span>{t("Sin mascotas · No se fuma dentro", "No pets · No smoking indoors")}</span>
            </li>
          </ul>
        </div>

        {/* Links */}
        <div>
          <h2 className="font-sans text-xs font-medium uppercase tracking-[0.18em] text-arena-500">{t("Explora", "Explore")}</h2>
          <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm md:grid-cols-1">
            {links.map((l) => (
              <li key={l.href}>
                <Link href={href(l.href)} className="hover:text-arena-300">
                  {l.label[lang]}
                </Link>
              </li>
            ))}
            <li>
              <Link href={href("/reservar")} className="font-medium text-arena-500 hover:text-arena-300">
                {t("Reservar", "Book")}
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-crema-50/10">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-laguna-300 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>
            © <Year /> {site.name}. {t("Todos los derechos reservados.", "All rights reserved.")}
          </p>
          <p className="flex gap-4">
            <Link href={href("/legal/terminos")} className="hover:text-crema-50">
              {t("Términos y condiciones", "Terms and conditions")}
            </Link>
            <Link href={href("/legal/privacidad")} className="hover:text-crema-50">
              {t("Aviso de privacidad", "Privacy notice")}
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
