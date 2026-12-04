import Image from "next/image";
import { Children, isValidElement, type ComponentProps, type ReactElement, type ReactNode } from "react";
import { Mdx, type MdxOverrides } from "@/components/content/Mdx";
import { Laguna } from "@/components/sections/Laguna";
import { Button } from "@/components/ui/Button";
import { PageHero } from "@/components/ui/PageHero";
import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";
import { cn } from "@/lib/cn";
import { getImagen, getPagina, splitSecciones } from "@/lib/content";
import { getI18n } from "@/lib/i18n-server";
import { pageMeta } from "@/lib/meta";

export async function generateMetadata() {
  return pageMeta(
    "/detox-digital",
    {
      title: "Detox digital",
      description: "Desconéctate para volver a ti: una escapada sin pantallas frente a la Laguna de Santa María del Oro, Nayarit. En familia o con amigos, con o sin alimentos.",
    },
    {
      title: "Digital detox",
      description: "Unplug to come back to yourself: a screen-free getaway by Santa María del Oro lake, Nayarit. With family or friends, with or without meals.",
    },
  );
}

/* One large photo per section of Bea's text, in reading order. */
const FOTOS = [
  "/images/detox-digital/dd-02-hamaca-en-el-jardin.jpg",
  "/images/detox-digital/dd-03-lectura-frente-a-la-laguna.jpg",
  "/images/detox-digital/dd-04-laguna-entre-los-arboles.jpg",
  "/images/detox-digital/dd-05-kayak-en-la-laguna.jpg",
  "/images/detox-digital/dd-06-foto-instantanea-laguna.jpg",
];

/** Paragraphs that are only italics become pull quotes. */
function Parrafo({ children }: ComponentProps<"p">) {
  const kids = Children.toArray(children);
  if (kids.length === 1 && isValidElement(kids[0]) && kids[0].type === "em") {
    const em = kids[0] as ReactElement<{ children?: ReactNode }>;
    return (
      <blockquote className="my-8 border-l-2 border-arena-500 pl-5 font-display text-xl leading-snug text-laguna-900 sm:text-2xl">
        {em.props.children}
      </blockquote>
    );
  }
  return <p>{children}</p>;
}

const overrides: MdxOverrides = { p: Parrafo };

export default async function DetoxDigitalPage() {
  const { lang, t, href } = await getI18n();
  const page = getPagina("detox-digital", lang);
  const hero = getImagen("/images/detox-digital/dd-01-sillas-frente-a-la-laguna.jpg", undefined, lang);
  const secciones = page ? splitSecciones(page.body) : [];

  return (
    <>
      <PageHero eyebrow={t("Detox digital", "Digital detox")} title={page?.titulo ?? t("Desconéctate para volver a ti", "Unplug to come back to yourself")} image={hero} size="tall" />

      {secciones.map((s, i) => {
        const foto = FOTOS[i] ? getImagen(FOTOS[i], undefined, lang) : null;
        const fotoDerecha = i % 2 === 1;
        return (
          <Section key={s.titulo ?? "intro"} tone={i % 2 === 0 ? "crema" : "blanco"} compact>
            <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-14">
              {foto ? (
                <Reveal className={cn("lg:col-span-6", fotoDerecha && "lg:order-2")}>
                  <div className="relative aspect-[4/3] overflow-hidden rounded-card shadow-card">
                    <Image src={foto.src} alt={foto.alt} fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" preload={i === 0} />
                  </div>
                </Reveal>
              ) : null}
              <Reveal delay={0.08} className="lg:col-span-6">
                {s.titulo ? <h2 className="text-h2 text-laguna-900">{s.titulo}</h2> : null}
                <Mdx source={s.body} className={cn(s.titulo && "mt-5")} overrides={overrides} />
              </Reveal>
            </div>
          </Section>
        );
      })}

      <Section tone="laguna" compact>
        <Laguna
          titulo={t("Planes sin pantalla", "Screen-free plans")}
          texto={t("Lo que se organiza desde la casa, incluido o con costo extra.", "What we can arrange from the house, included or at extra cost.")}
        />
      </Section>

      <Section tone="arena" compact containerSize="narrow">
        <div className="text-center">
          <h2 className="text-h2">{t("Reserva tu escapada", "Book your getaway")}</h2>
          <p className="mt-3 text-lede text-ink-500">
            {t("Tres casas con acceso privado a la laguna. Fin de semana o entre semana, con o sin alimentos.", "Three houses with private lake access. Weekend or midweek, with or without meals.")}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button href={href("/reservar")} size="lg">
              {t("Reservar", "Book now")}
            </Button>
            <Button href={href("/casas")} variant="secondary" size="lg">
              {t("Ver las casas", "See the houses")}
            </Button>
          </div>
        </div>
      </Section>
    </>
  );
}
