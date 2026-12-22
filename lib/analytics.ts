/**
 * Google Analytics 4 events for the guest's path. The tag only loads when
 * NEXT_PUBLIC_GA_ID is set (see components/analytics/GoogleAnalytics.tsx);
 * without it, `track` is a no-op (and logs in development).
 *
 * Never send personal data here (names, phones, emails): GA forbids it.
 */

export const GA_ID = process.env.NEXT_PUBLIC_GA_ID ?? "";

export type EventName =
  | "search_availability"
  | "view_calendar"
  | "select_house"
  | "begin_checkout"
  | "reservation_request"
  | "deposit_paid"
  | "whatsapp_click"
  | "view_retreat"
  | "quote_open"
  | "quote_estimate"
  | "quote_submit"
  | "filter_retreats"
  | "newsletter_signup"
  | "language_switch";

export type EventParams = Record<string, string | number | boolean | null | undefined>;

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

export function track(name: EventName, params: EventParams = {}) {
  if (typeof window === "undefined") return;
  const limpio = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ""));
  const conRuta = { page_path: window.location.pathname, ...limpio };
  if (window.gtag) window.gtag("event", name, conRuta);
  else if (process.env.NODE_ENV !== "production") console.debug("[analytics]", name, conRuta);
}

/** `data-track` attributes for links and buttons (read by TrackClicks). */
export function trackAttrs(name: EventName, params: EventParams = {}) {
  return { "data-track": name, "data-track-params": JSON.stringify(params) };
}
