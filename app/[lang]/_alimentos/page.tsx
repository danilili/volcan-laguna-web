import Image from "next/image";
import { MdxPage } from "@/components/content/MdxPage";
import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";
import { getImagenesDeCarpeta } from "@/lib/content";
import { getI18n } from "@/lib/i18n-server";
import { pageMeta } from "@/lib/meta";

// Hidden for launch at Bea's request (the "_" keeps this folder out of the routes). Rename to app/alimentos to publish it.
export async function generateMetadata() {
  return pageMeta(
    "/alimentos",
    { title: "Alimentos", description: "Cocina casera, de temporada y con vista al lago, para tu estancia o tu retiro." },
    { title: "Food", description: "Home-style, seasonal cooking with a lake view, for your stay or your retreat." },
  );
}

export default async function AlimentosPage() {
  const { lang, t } = await getI18n();
  const fotos = getImagenesDeCarpeta("alimentos", lang);
  return (
    <MdxPage
      slug="alimentos"
      fallbackTitle={t("Alimentos", "Food")}
      eyebrow={t("Cocina", "Kitchen")}
      image="/images/alimentos/alimentos-10-buffet-con-vista-al-lago.jpg"
      after={
        fotos.length ? (
          <Section tone="blanco" compact>
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
              {fotos.map((f, i) => (
                <Reveal as="li" key={f.src} delay={(i % 3) * 0.04}>
                  <div className="relative aspect-square overflow-hidden rounded-card">
                    <Image src={f.src} alt={f.alt} fill sizes="(min-width: 640px) 33vw, 50vw" className="object-cover" />
                  </div>
                </Reveal>
              ))}
            </ul>
          </Section>
        ) : null
      }
    />
  );
}
