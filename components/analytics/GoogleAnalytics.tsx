import Script from "next/script";
import { GA_ID } from "@/lib/analytics";
import { SCRIPT_INTERNO } from "@/lib/interno";
import { TrackClicks } from "./TrackClicks";

/**
 * GA4 tag. Page views (including client-side navigations) come from GA's
 * enhanced measurement; funnel events come from `track()`. Browsers marked as
 * internal (lib/interno.ts) send `traffic_type: "internal"` on every event.
 * It must be a `set` before `gtag("js")`: this property ignores the parameters
 * of `config` ("ignore duplicate instances of on-page configuration" is on in
 * the Google tag) and the first page_view fires as soon as `js` is processed.
 */
export function GoogleAnalytics() {
  return (
    <>
      {/* Rendered by the root layout, the one place `beforeInteractive` is allowed in the App Router; the rule only knows pages/_document. */}
      {/* eslint-disable-next-line @next/next/no-before-interactive-script-outside-document */}
      <Script id="vl-interno" strategy="beforeInteractive">
        {SCRIPT_INTERNO}
      </Script>
      {GA_ID ? (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
          <Script id="ga4" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;if(window.vlInterno)gtag('set',{traffic_type:'internal'});gtag('js',new Date());gtag('config','${GA_ID}');`}
          </Script>
        </>
      ) : null}
      <TrackClicks />
    </>
  );
}
