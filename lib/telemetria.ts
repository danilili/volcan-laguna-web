/**
 * Diagnostics, never in the way of a page: who hits the booking pages
 * (web_trafico) and how the Beds24 credit pool is doing (beds24_uso), written
 * straight to Supabase over REST with the service role. When the pool runs
 * low, "VL · alerta-beds24" in n8n tells D4ny on WhatsApp.
 * Tables: supabase/migrations/012_web_telemetria.sql, 013_web_trafico_interno.sql.
 *
 * Every call is bounded by a short timeout and swallows its own errors. No
 * Next.js imports, so proxy.ts and scripts can use it.
 */

const TIMEOUT_MS = 1500;
const DEFAULT_ALERT_WEBHOOK = "https://reservalia.app.n8n.cloud/webhook/vl-alerta-beds24";
/** Tell D4ny when fewer credits than this are left (the pool is 100 per 5 minutes). */
const ALERTA_RESTANTES = 30;
/** One alert per instance in this window; n8n also de-duplicates across instances. */
const ALERTA_CADA_MS = 10 * 60_000;

let avisado = 0;
let ultimaAlerta = 0;

/** The HTTP status, or 0 if the row was not sent. */
async function insertar(tabla: "web_trafico" | "beds24_uso", fila: Record<string, unknown>): Promise<number> {
  const url = process.env.SUPABASE_URL?.replace(/\/+$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    // Until D4ny sets the two variables in Vercel, keep the row in the runtime log instead.
    console.log(`[telemetria] ${tabla} ${JSON.stringify(fila)}`);
    avisar(`${tabla}: falta SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY`);
    return 0;
  }
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url)) {
    avisar(`${tabla}: SUPABASE_URL no parece la URL del proyecto (https://<ref>.supabase.co)`);
    return 0;
  }
  try {
    const res = await fetch(`${url}/rest/v1/${tabla}`, {
      method: "POST",
      headers: { apikey: key, authorization: `Bearer ${key}`, "content-type": "application/json", prefer: "return=minimal" },
      body: JSON.stringify(fila),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) avisar(`${tabla}: HTTP ${res.status}`);
    return res.status;
  } catch (e) {
    avisar(`${tabla}: ${e instanceof Error ? e.name : "error"}`);
    return 0;
  }
}

/** One line every 10 minutes at most, and never a value: only what is wrong. */
function avisar(mensaje: string): void {
  if (Date.now() - avisado < 10 * 60_000) return;
  avisado = Date.now();
  console.warn(`[telemetria] ${mensaje}`);
}

function corto(v: string | null, max: number): string | null {
  return v ? v.slice(0, max) : null;
}

function decodificar(v: string | null): string | null {
  if (!v) return null;
  try {
    return decodeURIComponent(v).slice(0, 80);
  } catch {
    return v.slice(0, 80);
  }
}

/** One row per request to a booking page: who asked, from where, for what. `prefetch` and `rsc` need `skipProxyUrlNormalize` (next.config.ts). */
export async function registrarVisita(req: { headers: Headers; nextUrl: { pathname: string; searchParams: URLSearchParams } }, extra: { esBot: boolean; bloqueado: boolean; interno: boolean }): Promise<void> {
  const h = req.headers;
  const q = req.nextUrl.searchParams;
  const fila = {
    ruta: req.nextUrl.pathname.slice(0, 120),
    casa: corto(q.get("casa"), 40),
    arrival: corto(q.get("arrival"), 12),
    departure: corto(q.get("departure"), 12),
    personas: corto(q.get("personas"), 6),
    mes: corto(q.get("mes"), 8),
    ip: corto(h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null, 45),
    pais: corto(h.get("x-vercel-ip-country"), 4),
    region: corto(h.get("x-vercel-ip-country-region"), 8),
    ciudad: decodificar(h.get("x-vercel-ip-city")),
    asn: corto(h.get("x-vercel-ip-as-number"), 12),
    ja4: corto(h.get("x-vercel-ja4-digest"), 64),
    ua: corto(h.get("user-agent"), 300),
    es_bot: extra.esBot,
    referer: corto(h.get("referer"), 300),
    idioma: corto(h.get("accept-language"), 40),
    prefetch: h.has("next-router-prefetch") || h.has("next-router-segment-prefetch") || h.get("purpose") === "prefetch",
    rsc: h.has("rsc"),
    sec_fetch_site: corto(h.get("sec-fetch-site"), 20),
    sec_fetch_mode: corto(h.get("sec-fetch-mode"), 20),
    bloqueado: extra.bloqueado,
  };
  if (!extra.interno) return void (await insertar("web_trafico", fila));
  // Supabase answers 400 while the `interno` column (migration 013) is missing: keep the visit anyway.
  if ((await insertar("web_trafico", { ...fila, interno: true })) === 400) await insertar("web_trafico", fila);
}

export type UsoBeds24 = { endpoint: string; status: number; costo: number | null; restantes: number | null };

/** One row per real Beds24 call, plus a WhatsApp alert to D4ny when the pool runs low. */
export async function registrarUsoBeds24(u: UsoBeds24): Promise<void> {
  const tareas: Promise<unknown>[] = [insertar("beds24_uso", { origen: "web", endpoint: u.endpoint.slice(0, 80), status: u.status, costo: u.costo, restantes: u.restantes })];
  const bajo = u.status === 429 || (u.restantes !== null && u.restantes < ALERTA_RESTANTES);
  if (bajo && Date.now() - ultimaAlerta > ALERTA_CADA_MS) {
    ultimaAlerta = Date.now();
    tareas.push(alertar({ motivo: u.status === 429 ? "429" : "pocos", origen: "web", ...u }));
  }
  await Promise.allSettled(tareas);
}

async function alertar(cuerpo: Record<string, unknown>): Promise<void> {
  const secret = process.env.N8N_WEBHOOK_SECRET;
  if (!secret) return;
  try {
    await fetch(process.env.N8N_ALERT_WEBHOOK || DEFAULT_ALERT_WEBHOOK, {
      method: "POST",
      headers: { "content-type": "application/json", "x-vl-web-secret": secret },
      body: JSON.stringify(cuerpo),
      signal: AbortSignal.timeout(3000),
    });
  } catch {
    // Diagnostics only.
  }
}
