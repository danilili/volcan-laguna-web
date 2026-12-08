import { NextResponse, userAgent, type NextFetchEvent, type NextRequest } from "next/server";
import { registrarVisita } from "@/lib/telemetria";

const RESERVAR = /^(\/en)?\/reservar(\/|$)/;

/**
 * Spanish lives at the bare URLs (/casas), English under /en (/en/casas).
 * Every page is in app/[lang], so bare URLs are rewritten to /es/… and a
 * stray /es/… is redirected to its bare URL (one canonical address each).
 */
export function proxy(request: NextRequest, event: NextFetchEvent) {
  const { pathname, search } = request.nextUrl;

  // Bots get the booking pages without dates: every dated URL costs a live
  // Beds24 call and the account's credit pool is shared with n8n / Tlali.
  if (RESERVAR.test(pathname)) {
    const esBot = userAgent(request).isBot;
    const bloqueado = esBot && Boolean(search);
    // Who is asking, for the traffic diagnosis (Supabase web_trafico).
    event.waitUntil(registrarVisita(request, { esBot, bloqueado }));
    if (bloqueado) return new NextResponse(null, { status: 403, headers: { "X-Robots-Tag": "noindex, nofollow" } });
  }

  if (pathname === "/en" || pathname.startsWith("/en/")) return NextResponse.next();

  if (pathname === "/es" || pathname.startsWith("/es/")) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.slice(3) || "/";
    return NextResponse.redirect(url, 308);
  }

  const url = request.nextUrl.clone();
  url.pathname = `/es${pathname === "/" ? "" : pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  // Pages only: skip the API, Next internals, metadata routes and any file with an extension.
  matcher: ["/((?!api|_next|robots\\.txt|sitemap\\.xml|favicon\\.ico|.*\\.[a-zA-Z0-9]+$).*)"],
};
