import Script from "next/script";
import { GA_ID } from "@/lib/analytics";
import { TrackClicks } from "./TrackClicks";

/**
 * GA4 tag. Page views (including client-side navigations) come from GA's
 * enhanced measurement; funnel events come from `track()`.
 */
export function GoogleAnalytics() {
  return (
    <>
      {GA_ID ? (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
          <Script id="ga4" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config','${GA_ID}');`}
          </Script>
        </>
      ) : null}
      <TrackClicks />
    </>
  );
}
