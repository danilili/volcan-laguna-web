import type { Metadata } from "next";
import { connection } from "next/server";
import { isValidElement, Suspense, type ReactNode } from "react";
import { IndiceLateral, type ItemIndice } from "@/components/content/IndiceLateral";
import { Mdx } from "@/components/content/Mdx";
import { FormularioRetiro } from "@/components/retiro/FormularioRetiro";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { PageHero } from "@/components/ui/PageHero";
import { YouTubeVideo } from "@/components/ui/YouTubeVideo";
import { Section } from "@/components/ui/Section";
import { Todo } from "@/components/ui/Todo";
import { addDays, getCalendarios, hoyISO, isBeds24Configured } from "@/lib/beds24";
import { getImagen, getPagina, splitSecciones } from "@/lib/content";
import { crearTokenFormulario } from "@/lib/form-token";
import { slugTitulo } from "@/lib/format";
import { ANTICIPACION_DIAS, CASAS_RETIRO, HORIZONTE_DIAS, MAXIMO_RETIRO, finesDeSemana, type FinDeSemana } from "@/lib/retiro";
import { whatsappUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Organiza tu retiro",
  description: `Retiros de 3 días y 2 noches frente a la laguna: hospedaje, 6 comidas basadas en plantas y espacios para tu grupo, hasta ${MAXIMO_RETIRO} personas. Solicita tu propuesta.`,
};

const SLUG = "organiza-tu-retiro";
const COTIZAR: ItemIndice = { id: "cotizar", titulo: "Solicita tu propuesta" };

/** Plain text of an MDX heading's children, to rebuild the same id the index links to. */
function texto(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(texto).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return texto(node.props.children);
  return "";
}

/**
 * Weekends a retreat can still take, from Beds24's live calendar. The form
 * only offers these, so nobody asks for dates we already know are taken.
 * Without Beds24 it returns null and the form falls back to free text.
 */
async function finesDisponibles(): Promise<FinDeSemana[] | null> {
  if (!isBeds24Configured()) return null;
  const desde = addDays(hoyISO(), ANTICIPACION_DIAS);
  const hasta = addDays(desde, HORIZONTE_DIAS);
  try {
    return finesDeSemana(desde, hasta, await getCalendarios(CASAS_RETIRO, desde, hasta));
  } catch (e) {
    console.error("[retiro] calendario", e instanceof Error ? e.message : e);
    return null;
  }
}

/** The form carries a signed timestamp and live availability, so it renders at request time. */
async function Formulario() {
  await connection();
  return <FormularioRetiro token={crearTokenFormulario()} fines={await finesDisponibles()} />;
}

/** Bea's induction video for facilitators (YouTube). */
const VIDEO_INDUCCION = "SKzG5iyaWV0";

export default function OrganizaTuRetiroPage() {
  const page = getPagina(SLUG);
  const hero = getImagen("/images/general/retiros-05-muelle-ceremonia-atardecer.jpg", page?.titulo ?? "Organiza tu retiro");
  const indice: ItemIndice[] = [
    ...splitSecciones(page?.body ?? "")
      .filter((s) => s.titulo)
      .map((s) => ({ id: slugTitulo(s.titulo ?? ""), titulo: s.titulo ?? "" })),
    COTIZAR,
  ];

  return (
    <>
      <PageHero eyebrow="Para facilitadores" title={page?.titulo ?? "Organiza tu retiro"} lede={page?.resumen} image={hero} size="tall">
        <div className="flex flex-wrap gap-3">
          <Button href="#cotizar" size="lg">
            Solicitar propuesta <Icon name="flecha" size={20} />
          </Button>
          <Button href={whatsappUrl("Hola, quiero cotizar un retiro en Volcán Laguna.")} variant="whatsapp" size="lg">
            <Icon name="whatsapp" size={20} /> WhatsApp
          </Button>
        </div>
      </PageHero>

      <Section tone="blanco" compact aria-labelledby="video-induccion">
        <div className="mx-auto max-w-3xl">
          <p className="mb-2 text-xs font-medium uppercase tracking-[0.18em] text-arena-600">Video de inducción</p>
          <h2 id="video-induccion" className="text-h2">
            Invierte 4 minutos para empaparte de nuestra propuesta
          </h2>
          <p className="mt-3 mb-6 text-lede text-ink-500">Aquí te describimos en este video cómo trabajamos.</p>
          <YouTubeVideo id={VIDEO_INDUCCION} titulo="Volcán Laguna: cómo trabajamos los retiros" />
        </div>
      </Section>

      <Section compact>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-x-12 lg:grid-cols-[13rem_minmax(0,1fr)]">
          <IndiceLateral items={indice} />
          <div className="mx-auto w-full max-w-3xl">
            {page ? (
              <Mdx
                source={page.body}
                overrides={{
                  h2: ({ children }) => (
                    <h2 id={slugTitulo(texto(children))} className="scroll-mt-32">
                      {children}
                    </h2>
                  ),
                }}
              />
            ) : (
              <Todo>Falta content/{SLUG}.mdx.</Todo>
            )}
            {page?.actualizado ? <p className="mt-8 text-xs text-ink-500">Última actualización: {page.actualizado}</p> : null}

            <div id={COTIZAR.id} className="mt-14 scroll-mt-32 rounded-card bg-arena-100 p-5 sm:p-8">
              <h2 className="font-display text-3xl text-laguna-900">Solicita tu propuesta</h2>
              <p className="mt-2 mb-6 text-ink-700">Elige el paquete y un fin de semana libre; te escribimos por WhatsApp con la propuesta completa.</p>
              <Suspense fallback={<p className="text-sm text-ink-500">Cargando fechas disponibles…</p>}>
                <Formulario />
              </Suspense>
            </div>
          </div>
        </div>
      </Section>
    </>
  );
}
