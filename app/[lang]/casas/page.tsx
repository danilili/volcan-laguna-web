import { CasaCard } from "@/components/sections/CasaCard";
import { getPara4 } from "@/components/sections/Casas";
import { PageHero } from "@/components/ui/PageHero";
import { Reveal } from "@/components/ui/Reveal";
import { Section, SectionHeading } from "@/components/ui/Section";
import { getCasas, getImagen } from "@/lib/content";
import { getI18n } from "@/lib/i18n-server";
import { pageMeta } from "@/lib/meta";

export async function generateMetadata() {
  return pageMeta(
    "/casas",
    { title: "Casas", description: "Casa Santuario, Casa Los Mangos y Casa Moringa: tres casas a la orilla de la laguna, para 4 a 12 personas." },
    { title: "Houses", description: "Casa Santuario, Casa Los Mangos and Casa Moringa: three lakeside houses for 4 to 12 guests." },
  );
}

export default async function CasasPage() {
  const { lang, t } = await getI18n();
  const PARA_4 = getPara4(lang);
  const casas = getCasas(lang);
  const principales = casas.filter((c) => !c.padre);
  const variantes = casas.filter((c) => c.padre);
  const hero = getImagen("/images/general/general-02-lago-desde-el-jardin.jpg", t("La laguna desde el jardín", "The lake from the garden"), lang);

  return (
    <>
      <PageHero
        eyebrow={t("Las casas", "The houses")}
        title={t("Tres casas, una laguna", "Three houses, one lake")}
        lede={t(
          "Ven a disfrutar de la laguna de Santa María del Oro en una casa privada, con la tranquilidad y exclusividad de compartir el espacio únicamente con tu grupo.",
          "Come enjoy the Santa María del Oro lake from a private house, with the peace and privacy of sharing the space only with your group.",
        )}
        image={hero}
      />
      <Section compact>
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {principales.map((c, i) => (
            <Reveal as="li" key={c.slug} delay={i * 0.06}>
              <CasaCard casa={c} alt={getImagen(c.imagenPrincipal, c.nombre, lang).alt} priority={i === 0} className="h-full" />
            </Reveal>
          ))}
        </ul>
        {variantes.length ? (
          <>
            <SectionHeading className="mt-14" eyebrow={PARA_4.eyebrow} title={PARA_4.titulo} lede={PARA_4.texto} />
            <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:max-w-4xl">
              {variantes.map((c, i) => (
                <Reveal as="li" key={c.slug} delay={i * 0.06}>
                  <CasaCard casa={c} alt={getImagen(c.imagenPrincipal, c.nombre, lang).alt} className="h-full" />
                </Reveal>
              ))}
            </ul>
          </>
        ) : null}
      </Section>
    </>
  );
}
