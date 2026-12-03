import { Croquis } from "@/components/sections/Croquis";
import { Mapa } from "@/components/sections/Mapa";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { PageHero } from "@/components/ui/PageHero";
import { Section } from "@/components/ui/Section";
import { Todo } from "@/components/ui/Todo";
import { getImagen } from "@/lib/content";
import { getI18n } from "@/lib/i18n-server";
import { pageMeta } from "@/lib/meta";
import { site, whatsappUrl } from "@/lib/site";

export async function generateMetadata() {
  return pageMeta(
    "/contacto",
    { title: "Contacto", description: "Escríbenos por WhatsApp o correo. Paseo de la Rivera, La Laguna, Santa María del Oro, Nayarit." },
    { title: "Contact", description: "Message us on WhatsApp or by email. Paseo de la Rivera, La Laguna, Santa María del Oro, Nayarit, Mexico." },
  );
}

export default async function ContactoPage() {
  const { lang, t } = await getI18n();
  const hero = getImagen("/images/general/general-03-escalinata-flores.jpg", t("Escalinata con flores hacia la laguna", "Flower-lined steps down to the lake"), lang);
  return (
    <>
      <PageHero
        eyebrow={t("Contacto", "Contact")}
        title={t("Hablemos", "Let's talk")}
        lede={t("Respondemos por WhatsApp casi siempre el mismo día.", "We usually reply on WhatsApp the same day. English is fine.")}
        image={hero}
      >
        <div className="flex flex-wrap gap-3">
          <Button href={whatsappUrl(lang === "en" ? "Hi, I'd like some information about Volcán Laguna." : undefined)} variant="whatsapp" size="lg">
            <Icon name="whatsapp" size={20} /> {site.phoneDisplay}
          </Button>
          <Button href={`mailto:${site.email}`} variant="inverse" size="lg">
            <Icon name="correo" size={20} /> {t("Correo", "Email")}
          </Button>
        </div>
      </PageHero>
      <Section compact>
        <Mapa titulo={t("Cómo llegar", "Getting here")} texto={t("A la orilla de la laguna, en el pueblo de La Laguna.", "On the shore of the lake, in the village of La Laguna.")} />
      </Section>
      <Section tone="blanco" compact>
        <Croquis />
      </Section>
      <Section compact containerSize="narrow">
        <Todo>Formulario de contacto (correo como copia; WhatsApp es el canal principal) en la semana 3.</Todo>
      </Section>
    </>
  );
}
