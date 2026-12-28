import type { Metadata, Viewport } from "next";
import { Fraunces, Inter } from "next/font/google";
import "../globals.css";
import { GoogleAnalytics } from "@/components/analytics/GoogleAnalytics";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { HideOnCheckout } from "@/components/layout/HideOnCheckout";
import { WhatsAppFloat } from "@/components/layout/WhatsAppFloat";
import { LANGS } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n-server";
import { indexable, site } from "@/lib/site";

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  display: "swap",
  axes: ["opsz", "SOFT"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export function generateStaticParams() {
  return LANGS.map((lang) => ({ lang }));
}

export async function generateMetadata(): Promise<Metadata> {
  const { t, lang } = await getI18n();
  return {
    metadataBase: new URL(site.url),
    // Pre-launch: keep the whole site out of search results (see lib/site.ts).
    ...(indexable ? {} : { robots: { index: false, follow: false } }),
    title: {
      default: t(`${site.name} · Casas y retiros en la Laguna de Santa María del Oro`, `${site.name} · Lakeside houses and retreats in Santa María del Oro, Mexico`),
      template: `%s · ${site.name}`,
    },
    description: t(
      "Tres casas a la orilla de la Laguna de Santa María del Oro, Nayarit. Hospedaje para familias y grupos, y retiros con vista al lago.",
      "Three houses on the shore of Santa María del Oro crater lake in Nayarit, Mexico. Stays for families and groups, and retreats facing the lake.",
    ),
    openGraph: {
      type: "website",
      locale: lang === "en" ? "en_US" : "es_MX",
      alternateLocale: lang === "en" ? "es_MX" : "en_US",
      siteName: site.name,
      // Default link preview (WhatsApp, Facebook, X), made by scripts/render-og.ts.
      images: [
        {
          url: "/og/home.jpg",
          width: 1200,
          height: 630,
          type: "image/jpeg",
          alt: t("Muelle de Volcán Laguna sobre el agua azul de la Laguna de Santa María del Oro", "Volcán Laguna dock on the blue water of the Santa María del Oro crater lake"),
        },
      ],
    },
    twitter: { card: "summary_large_image" },
  };
}

export const viewport: Viewport = {
  themeColor: "#0a2a36",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const { lang, t } = await getI18n();
  return (
    <html lang={lang === "en" ? "en" : "es-MX"} className={`${fraunces.variable} ${inter.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <a
          href="#contenido"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:rounded-pill focus:bg-arena-500 focus:px-4 focus:py-2 focus:text-laguna-950"
        >
          {t("Ir al contenido", "Skip to content")}
        </a>
        <Header />
        <main id="contenido" className="flex-1">
          {children}
        </main>
        <Footer />
        <HideOnCheckout>
          <WhatsAppFloat />
        </HideOnCheckout>
        <GoogleAnalytics />
      </body>
    </html>
  );
}
