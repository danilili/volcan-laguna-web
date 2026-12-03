/**
 * Renders the "croquis": the drive from the town of Santa María del Oro down
 * to the property, drawn over OpenStreetMap tiles, into
 * public/images/mapa/croquis.jpg. Run once (and again if the pin moves):
 *
 *   pnpm render:croquis
 *
 * The route comes from the public OSRM demo server, asked one time here and
 * never at runtime. Attribution "© OpenStreetMap contributors" must stay
 * visible next to the image (ODbL).
 */

import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { site } from "../lib/site";

const TILE = 256;
const USER_AGENT = "volcan-laguna-web/render-croquis (volcanlagunamx@gmail.com)";
/** Town of Santa María del Oro (OSM "town" node). */
const PUEBLO = { lat: 21.3324042, lng: -104.586249 };
const CASA = site.geo;

const CSS_W = 720;
const CSS_H = 900;
const SCALE = 2;
const W = CSS_W * SCALE;
const H = CSS_H * SCALE;
const PAD = 90 * SCALE;

const COLORS = { route: "#0f3a4a", routeEdge: "#f6f1e7", pin: "#c99a3c", town: "#0f3a4a", text: "#0f3a4a", halo: "#fbf8f2" };

function world(lat: number, lng: number, z: number) {
  const n = 2 ** z * TILE;
  const latRad = (lat * Math.PI) / 180;
  return {
    x: ((lng + 180) / 360) * n,
    y: ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n,
  };
}

async function route(): Promise<[number, number][]> {
  const url = `https://router.project-osrm.org/route/v1/driving/${PUEBLO.lng},${PUEBLO.lat};${CASA.lng},${CASA.lat}?overview=full&geometries=geojson`;
  const res = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
  if (!res.ok) throw new Error(`OSRM HTTP ${res.status}`);
  const data = (await res.json()) as { routes: { distance: number; duration: number; geometry: { coordinates: [number, number][] } }[] };
  const r = data.routes[0];
  console.log(`route: ${(r.distance / 1000).toFixed(1)} km, ${Math.round(r.duration / 60)} min`);
  return r.geometry.coordinates;
}

async function tile(z: number, x: number, y: number): Promise<Buffer> {
  const res = await fetch(`https://tile.openstreetmap.org/${z}/${x}/${y}.png`, { headers: { "User-Agent": USER_AGENT } });
  if (!res.ok) throw new Error(`tile ${z}/${x}/${y}: HTTP ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

async function main() {
  const coords = await route();
  const pts = [...coords.map(([lng, lat]) => ({ lat, lng })), PUEBLO, CASA];

  // Highest zoom where the whole drive fits inside the padded frame.
  let z = 17;
  for (; z > 8; z--) {
    const xs = pts.map((p) => world(p.lat, p.lng, z).x);
    const ys = pts.map((p) => world(p.lat, p.lng, z).y);
    if (Math.max(...xs) - Math.min(...xs) <= W - 2 * PAD && Math.max(...ys) - Math.min(...ys) <= H - 2 * PAD) break;
  }
  const xs = pts.map((p) => world(p.lat, p.lng, z).x);
  const ys = pts.map((p) => world(p.lat, p.lng, z).y);
  const left = (Math.min(...xs) + Math.max(...xs)) / 2 - W / 2;
  const top = (Math.min(...ys) + Math.max(...ys)) / 2 - H / 2;

  const x0 = Math.floor(left / TILE);
  const y0 = Math.floor(top / TILE);
  const x1 = Math.floor((left + W) / TILE);
  const y1 = Math.floor((top + H) / TILE);
  const tiles: { input: Buffer; left: number; top: number }[] = [];
  for (let tx = x0; tx <= x1; tx++) {
    for (let ty = y0; ty <= y1; ty++) {
      tiles.push({ input: await tile(z, tx, ty), left: (tx - x0) * TILE, top: (ty - y0) * TILE });
      process.stdout.write(".");
    }
  }
  process.stdout.write("\n");

  const base = await sharp({ create: { width: (x1 - x0 + 1) * TILE, height: (y1 - y0 + 1) * TILE, channels: 3, background: "#e3f0f4" } })
    .composite(tiles)
    .png()
    .toBuffer();
  const cropped = await sharp(base)
    .extract({ left: Math.round(left - x0 * TILE), top: Math.round(top - y0 * TILE), width: W, height: H })
    // Soften the map so the route reads first.
    .modulate({ saturation: 0.55, brightness: 1.04 })
    .png()
    .toBuffer();

  const px = (p: { lat: number; lng: number }) => {
    const w = world(p.lat, p.lng, z);
    return { x: w.x - left, y: w.y - top };
  };
  const line = coords.map(([lng, lat]) => px({ lat, lng })).map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const a = px(PUEBLO);
  const b = px(CASA);
  const s = SCALE;
  const label = (x: number, y: number, text: string, anchor: "start" | "end") =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="Helvetica, Arial, sans-serif" font-size="${17 * s}" font-weight="700" fill="${COLORS.text}" stroke="${COLORS.halo}" stroke-width="${6 * s}" paint-order="stroke" stroke-linejoin="round">${text}</text>`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <polyline points="${line}" fill="none" stroke="${COLORS.routeEdge}" stroke-width="${11 * s}" stroke-linecap="round" stroke-linejoin="round"/>
    <polyline points="${line}" fill="none" stroke="${COLORS.route}" stroke-width="${6 * s}" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="${a.x}" cy="${a.y}" r="${9 * s}" fill="${COLORS.halo}" stroke="${COLORS.town}" stroke-width="${4 * s}"/>
    ${label(a.x - 16 * s, a.y + 6 * s, "Santa María del Oro", "end")}
    <circle cx="${b.x}" cy="${b.y}" r="${12 * s}" fill="${COLORS.pin}" stroke="${COLORS.halo}" stroke-width="${4 * s}"/>
    ${label(b.x + 20 * s, b.y + 6 * s, "Volcán Laguna", "start")}
  </svg>`;

  const outDir = path.join(process.cwd(), "public", "images", "mapa");
  fs.mkdirSync(outDir, { recursive: true });
  const out = path.join(outDir, "croquis.jpg");
  await sharp(cropped).composite([{ input: Buffer.from(svg) }]).jpeg({ quality: 82, mozjpeg: true }).toFile(out);
  console.log(`wrote ${path.relative(process.cwd(), out)} at z${z}, ${W}×${H}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
