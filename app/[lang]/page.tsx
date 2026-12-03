import { Section } from "@/components/ui/Section";
import { Caminos, Casas, Hero, Laguna, Mapa, Resenas, Retiros, Somos } from "@/components/sections";
import { getI18n } from "@/lib/i18n-server";
import { getCasas, getCasasPrincipales, getHome, getImagen, getResenas, getRetirosProximos } from "@/lib/content";

/* Hero loop cut from Bea's "This is Volcán Laguna 2025" reel (see scripts/hero-video.sh). */
const HERO_VIDEO = {
  desktop: [{ src: "/video/hero-1080.mp4", type: "video/mp4" as const }],
  mobile: [{ src: "/video/hero-720.mp4", type: "video/mp4" as const }],
  poster: "/video/hero-poster.jpg",
};

/* Aerial photos: poster/fallback for the hero video (and the whole hero under reduced motion). */
const HERO_SLIDES = [
  "/images/general/general-04-vista-aerea-volcan-laguna.jpg",
  "/images/santuario/santuario-01-vista-aerea-jacuzzi-lago.jpg",
  "/images/general/general-05-amanecer-en-el-lago.jpg",
];

export default async function HomePage() {
  const { lang, t } = await getI18n();
  const home = getHome(lang);
  const s = home.secciones;
  const casas = getCasas(lang);
  const principales = getCasasPrincipales(lang);
  const proximo = getRetirosProximos(lang)[0] ?? null;
  const slides = HERO_SLIDES.map((src) => getImagen(src, t("Volcán Laguna desde el aire", "Volcán Laguna from above"), lang));

  return (
    <>
      <Hero frase={home.fraseHero} subtitulo={home.subtituloHero} slides={slides} video={HERO_VIDEO} />

      <Section id="caminos" tone="blanco" compact>
        <Caminos />
      </Section>

      <Section id="somos" compact>
        <Somos
          titulo={s.somos?.titulo ?? "Somos…"}
          texto={s.somos?.texto}
          casas={casas.map((c) => ({
            slug: c.slug,
            nombre: c.nombre,
            capacidad: c.capacidad,
            recamaras: c.recamaras,
            banos: c.banos,
            precioNoche: c.precioNoche,
            imagenPrincipal: c.imagenPrincipal,
            alt: getImagen(c.imagenPrincipal, c.nombre, lang).alt,
          }))}
        />
      </Section>

      <Section id="casas" tone="blanco" compact>
        <Casas casas={principales} variantes={casas.filter((c) => c.padre)} titulo={s.casas?.titulo ?? t("Tres casas, una laguna", "Three houses, one lake")} texto={s.casas?.texto} />
      </Section>

      <Section id="la-laguna" compact>
        <Laguna titulo={s.laguna?.titulo ?? t("La laguna", "The lake")} texto={s.laguna?.texto} />
      </Section>

      <Section id="retiros" tone="laguna" compact>
        <Retiros titulo={s.retiros?.titulo ?? t("Retiros", "Retreats")} texto={s.retiros?.texto} proximo={proximo} />
      </Section>

      <Section id="resenas" compact>
        <Resenas titulo={s.resenas?.titulo ?? t("Lo que dicen nuestros huéspedes", "What our guests say")} texto={s.resenas?.texto} resenas={getResenas()} />
      </Section>

      <Section id="mapa" tone="blanco" compact>
        <Mapa titulo={s.mapa?.titulo ?? t("A la orilla de la laguna", "On the shore of the lake")} texto={s.mapa?.texto} />
      </Section>
    </>
  );
}
