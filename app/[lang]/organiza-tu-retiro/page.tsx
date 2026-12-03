import { connection } from "next/server";
import { isValidElement, Suspense, type ReactNode } from "react";
import { IndiceLateral, type ItemIndice } from "@/components/content/IndiceLateral";
import { Mdx } from "@/components/content/Mdx";
import { AbrirCotizador, CotizadorDialog, HASH_COTIZAR } from "@/components/retiro/Cotizador";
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
import { getI18n } from "@/lib/i18n-server";
import { pageMeta } from "@/lib/meta";
import { ANTICIPACION_DIAS, CASAS_RETIRO, HORIZONTE_DIAS, MAXIMO_RETIRO, finesDeSemana, type FinDeSemana } from "@/lib/retiro";
import { whatsappUrl } from "@/lib/site";

const SLUG = "organiza-tu-retiro";

export async function generateMetadata() {
  return pageMeta(
    `/${SLUG}`,
    {
      title: "Organiza tu retiro",
      description: `Retiros de 3 días y 2 noches frente a la laguna: hospedaje, 6 comidas basadas en plantas y espacios para tu grupo, hasta ${MAXIMO_RETIRO} personas. Solicita tu propuesta.`,
    },
    {
      title: "Plan your retreat",
      description: `3-day, 2-night retreats on the lake: lodging, 6 plant-based meals and spaces for your group, up to ${MAXIMO_RETIRO} people. Request your proposal.`,
    },
  );
}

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

export default async function OrganizaTuRetiroPage() {
  const { lang, t } = await getI18n();
  const page = getPagina(SLUG, lang);
  const titulo = page?.titulo ?? t("Organiza tu retiro", "Plan your retreat");
  const hero = getImagen("/images/general/retiros-05-muelle-ceremonia-atardecer.jpg", titulo, lang);
  const COTIZAR: ItemIndice = { id: HASH_COTIZAR, titulo: t("Cotiza tu retiro", "Get a quote") };
  const ledeCotizador = t(
    "Elige el paquete y un fin de semana libre; te escribimos por WhatsApp con la propuesta completa.",
    "Choose a package and an open weekend, and we'll send you the full proposal on WhatsApp.",
  );
  const indice: ItemIndice[] = [
    ...splitSecciones(page?.body ?? "")
      .filter((s) => s.titulo)
      .map((s) => ({ id: slugTitulo(s.titulo ?? ""), titulo: s.titulo ?? "" })),
    COTIZAR,
  ];

  return (
    <>
      <PageHero eyebrow={t("Para facilitadores", "For facilitators")} title={titulo} lede={page?.resumen} image={hero} size="tall">
        <div className="flex flex-wrap gap-3">
          <AbrirCotizador origen="hero" size="lg">
            <Icon name="calendario" size={20} /> {t("Cotiza tu retiro", "Get a quote")}
          </AbrirCotizador>
          <Button href={whatsappUrl(t("Hola, quiero cotizar un retiro en Volcán Laguna.", "Hi, I'd like a quote for a retreat at Volcán Laguna."))} variant="whatsapp" size="lg">
            <Icon name="whatsapp" size={20} /> WhatsApp
          </Button>
        </div>
      </PageHero>

      <Section tone="blanco" compact aria-labelledby="video-induccion">
        <div className="mx-auto max-w-3xl">
          <p className="mb-2 text-xs font-medium uppercase tracking-[0.18em] text-arena-600">{t("Video de inducción", "Orientation video")}</p>
          <h2 id="video-induccion" className="text-h2">
            {t("Invierte 4 minutos para empaparte de nuestra propuesta", "Take 4 minutes to get a feel for what we offer")}
          </h2>
          <p className="mt-3 mb-6 text-lede text-ink-500">
            {t("Aquí te describimos en este video cómo trabajamos.", "In this video we walk you through how we work.")}
            {lang === "en" ? <span className="text-base"> (video in Spanish)</span> : null}
          </p>
          <YouTubeVideo
            id={VIDEO_INDUCCION}
            titulo={t("Volcán Laguna: cómo trabajamos los retiros", "Volcán Laguna: how we host retreats (in Spanish)")}
            etiqueta={lang === "en" ? "Video · 4 min · in Spanish, with sound" : undefined}
          />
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
            {page?.actualizado ? <p className="mt-8 text-xs text-ink-500">
                {t("Última actualización", "Last updated")}: {page.actualizado}
              </p> : null}

            <div id={COTIZAR.id} className="mt-14 scroll-mt-32 rounded-card bg-arena-100 p-5 text-center sm:p-8">
              <h2 className="font-display text-3xl text-laguna-900">{COTIZAR.titulo}</h2>
              <p className="mx-auto mt-2 mb-6 max-w-xl text-ink-700">{ledeCotizador}</p>
              <AbrirCotizador origen="final_de_pagina" size="lg">
                <Icon name="calendario" size={20} /> {t("Abrir el cotizador", "Open the quote form")}
              </AbrirCotizador>
            </div>
          </div>
        </div>
      </Section>

      <CotizadorDialog titulo={COTIZAR.titulo} lede={ledeCotizador}>
        <Suspense fallback={<p className="text-sm text-ink-500">{t("Cargando fechas disponibles…", "Loading available dates…")}</p>}>
          <Formulario />
        </Suspense>
      </CotizadorDialog>
    </>
  );
}
