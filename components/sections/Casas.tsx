import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/Section";
import type { Casa } from "@/lib/content";
import { getImagen } from "@/lib/content";
import { getI18n } from "@/lib/i18n-server";
import type { Lang } from "@/lib/i18n";
import { makeT } from "@/lib/i18n";
import { CasaCard } from "./CasaCard";

export function getPara4(lang: Lang) {
  const t = makeT(lang);
  return {
    eyebrow: t("Entre semana", "Weekdays"),
    titulo: t("Para 4 personas · de lunes a jueves", "For 4 guests · Monday to Thursday"),
    texto: t(
      "Una recámara principal y una más, con el muelle y el jardín para ustedes. Los fines de semana estas opciones se abren solo una semana antes, cuando la casa completa sigue libre.",
      "The main bedroom plus one more, with the dock and the garden to yourselves. On weekends these options open only one week ahead, when the whole house is still free.",
    ),
  };
}

/* Phone: horizontal snap row. Tablet+: grid. */
const row = "-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:overflow-visible sm:px-0";
const item = "w-[82%] shrink-0 snap-center sm:w-auto";

export async function Casas({ casas, variantes = [], titulo, texto }: { casas: Casa[]; variantes?: Casa[]; titulo: string; texto?: string }) {
  const { lang, t, href } = await getI18n();
  const PARA_4 = getPara4(lang);
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <SectionHeading eyebrow={t("Las casas", "The houses")} title={titulo} lede={texto} />
        <Button href={href("/casas")} variant="secondary" size="sm" className="hidden sm:inline-flex">
          {t("Ver todas", "See all")}
        </Button>
      </div>

      <ul className={`${row} mt-8 sm:grid-cols-2 lg:grid-cols-3`}>
        {casas.map((c, i) => (
          <Reveal as="li" key={c.slug} delay={i * 0.06} className={item}>
            <CasaCard casa={c} alt={getImagen(c.imagenPrincipal, c.nombre, lang).alt} priority={i === 0} className="h-full" />
          </Reveal>
        ))}
      </ul>

      {variantes.length ? (
        <>
          <SectionHeading className="mt-12" eyebrow={PARA_4.eyebrow} title={PARA_4.titulo} lede={PARA_4.texto} />
          <ul className={`${row} mt-6 sm:grid-cols-2 lg:max-w-4xl`}>
            {variantes.map((c, i) => (
              <Reveal as="li" key={c.slug} delay={i * 0.06} className={item}>
                <CasaCard casa={c} alt={getImagen(c.imagenPrincipal, c.nombre, lang).alt} className="h-full" />
              </Reveal>
            ))}
          </ul>
        </>
      ) : null}

      <div className="mt-6 sm:hidden">
        <Button href={href("/casas")} variant="secondary" fullWidth>
          {t("Ver todas las casas", "See all the houses")}
        </Button>
      </div>
    </>
  );
}
