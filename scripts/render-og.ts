/**
 * Link-preview images (Open Graph) for the retreats: one 1200x630 JPEG per
 * retreat in public/og/retiros/<slug>.jpg, cropped from its cover photo, plus
 * retiros.jpg for the list. WhatsApp skips heavy images, so each one stays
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
const OUT = path.join(PUBLIC, "og/retiros");

type Retiro = { slug: string; imagenes: { src: string }[] };

async function render(src: string, slug: string) {
  const foto = sharp(path.join(PUBLIC, src)).rotate().resize(W, H, { fit: "cover" });
  let quality = 82;
  let jpg = await foto.clone().jpeg({ quality, mozjpeg: true }).toBuffer();
  while (jpg.length > MAX_BYTES && quality > 50) {
    quality -= 6;
    jpg = await foto.clone().jpeg({ quality, mozjpeg: true }).toBuffer();
  }
  if (jpg.length > MAX_BYTES) throw new Error(`${slug}: ${jpg.length} bytes, over the WhatsApp limit`);
  fs.writeFileSync(path.join(OUT, `${slug}.jpg`), jpg);
  console.log(`${slug}.jpg ${Math.round(jpg.length / 1024)} KB (q${quality})`);
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const retiros: Retiro[] = JSON.parse(fs.readFileSync("content/retiros.json", "utf8"));
  await render("/images/general/retiros-05-muelle-ceremonia-atardecer.jpg", "retiros");
  // Same fallback photo as the cards on /retiros.
  for (const r of retiros) await render(r.imagenes[0]?.src ?? "/images/general/retiros-03-jardin-arboles.jpg", r.slug);
}

main();
