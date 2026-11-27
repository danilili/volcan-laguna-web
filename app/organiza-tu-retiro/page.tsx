import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { MdxPage } from "@/components/content/MdxPage";
import { FormularioRetiro } from "@/components/retiro/FormularioRetiro";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Section } from "@/components/ui/Section";
import { crearTokenFormulario } from "@/lib/form-token";
import { MAXIMO_RETIRO } from "@/lib/retiro";
import { whatsappUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Organiza tu retiro",
  description: `Retiros de 3 días y 2 noches frente a la laguna: hospedaje, 6 comidas basadas en plantas y espacios para tu grupo, hasta ${MAXIMO_RETIRO} personas. Solicita tu propuesta.`,
};

/** The form carries a signed timestamp, so it renders at request time. */
async function Formulario() {
  await connection();
  return <FormularioRetiro token={crearTokenFormulario()} />;
}

export default function OrganizaTuRetiroPage() {
  return (
    <MdxPage
      slug="organiza-tu-retiro"
      fallbackTitle="Organiza tu retiro"
      eyebrow="Para facilitadores"
      image="/images/general/retiros-05-muelle-ceremonia-atardecer.jpg"
      size="tall"
      heroChildren={
        <div className="flex flex-wrap gap-3">
          <Button href="#cotizar" size="lg">
            Solicitar propuesta <Icon name="flecha" size={20} />
          </Button>
          <Button href={whatsappUrl("Hola, quiero cotizar un retiro en Volcán Laguna.")} variant="whatsapp" size="lg">
            <Icon name="whatsapp" size={20} /> WhatsApp
          </Button>
        </div>
      }
      after={
        <Section tone="arena" compact containerSize="narrow" id="cotizar" className="scroll-mt-20">
          <h2 className="font-display text-3xl text-laguna-900">Solicita tu propuesta</h2>
          <p className="mt-2 mb-6 text-ink-700">Cuéntanos de tu grupo y te escribimos por WhatsApp con la disponibilidad y la propuesta completa.</p>
          <Suspense fallback={null}>
            <Formulario />
          </Suspense>
        </Section>
      }
    />
  );
}
