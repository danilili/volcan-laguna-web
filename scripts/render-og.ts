/**
 * Link-preview images (Open Graph), 1200x630 JPEG: public/og/home.jpg (Home and
 * every page without its own), and public/og/retiros/<slug>.jpg per retreat,
 * cropped from its cover photo, plus retiros.jpg for the list. WhatsApp skips heavy images, so each one stays
 * under 300 KB. `pnpm build` runs it, so new retreats get theirs; the output is
 * not in the repo.
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const W = 1200;
const H = 630;
const MAX_BYTES = 300_000;
const PUBLIC = path.join(process.cwd(), "public");
const OUT = path.join(PUBLIC, "og");

type Retiro = { slug: string; imagenes: { src: string }[] };

async function render(src: string, nombre: string) {
  const foto = sharp(path.join(PUBLIC, src)).rotate().resize(W, H, { fit: "cover" });
  let quality = 82;
  let jpg = await foto.clone().jpeg({ quality, mozjpeg: true }).toBuffer();
  while (jpg.length > MAX_BYTES && quality > 50) {
    quality -= 6;
    jpg = await foto.clone().jpeg({ quality, mozjpeg: true }).toBuffer();
  }
  if (jpg.length > MAX_BYTES) throw new Error(`${nombre}: ${jpg.length} bytes, over the WhatsApp limit`);
  fs.writeFileSync(path.join(OUT, `${nombre}.jpg`), jpg);
  console.log(`${nombre}.jpg ${Math.round(jpg.length / 1024)} KB (q${quality})`);
}

async function main() {
  fs.mkdirSync(path.join(OUT, "retiros"), { recursive: true });
  const retiros: Retiro[] = JSON.parse(fs.readFileSync("content/retiros.json", "utf8"));
  await render("/images/santuario/santuario-02-muelle-privado-lago.jpg", "home");
  await render("/images/general/retiros-05-muelle-ceremonia-atardecer.jpg", "retiros/retiros");
  // Same fallback photo as the cards on /retiros.
  for (const r of retiros) await render(r.imagenes[0]?.src ?? "/images/general/retiros-03-jardin-arboles.jpg", `retiros/${r.slug}`);
}

main();
