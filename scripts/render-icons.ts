/**
 * Site icons from the Volcán Laguna emblem (public/brand/vl-emblema-*.png):
 * app/favicon.ico (16, 32, 48) and app/apple-icon.png (180). The emblem's hair
 * lines and triple frame blur at tab size, so the figure is redrawn here with
 * thicker strokes and no frame. Run `pnpm render:icons` if the logo changes.
 */
import fs from "node:fs";
import sharp from "sharp";

const FONDO = "#0a2a36"; // laguna-900, same as themeColor
const LINEA = "#fffdf7";

// Coordinates traced over the 374 px emblem.
const MONTANA = "M41 235 71 203H105V170L137 137H239L270 170V203H302L333 235";
const VL = "M137 137V269H71V304H137V337L187 237 238 337V137";
const TRIANGULOS = "M271 237H304V297ZM270 294V337H304Z";
const PUNTO = (lado: number) => `<rect x="${187 - lado / 2}" y="${187 - lado / 2}" width="${lado}" height="${lado}" fill="${LINEA}"/>`;

type Opciones = { vista: [number, number, number]; trazo: number; punto: number; radio: number; triangulos: boolean; marco: boolean };

function svg(px: number, o: Opciones): Buffer {
  const [x, y, lado] = o.vista;
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="${x} ${y} ${lado} ${lado}">` +
      `<rect x="${x}" y="${y}" width="${lado}" height="${lado}" rx="${o.radio}" fill="${FONDO}"/>` +
      `<g fill="none" stroke="${LINEA}" stroke-width="${o.trazo}" stroke-linejoin="miter">` +
      `<path d="${MONTANA}"/><path d="${VL}"/>` +
      (o.triangulos ? `<path d="${TRIANGULOS}"/>` : "") +
      (o.marco ? `<rect x="41" y="40" width="292" height="309"/>` : "") +
      `</g>${PUNTO(o.punto)}</svg>`,
  );
}

const png = (px: number, o: Opciones) => sharp(svg(px, o)).ensureAlpha().png().toBuffer();

/** ICO container with PNG entries. */
function ico(entradas: { px: number; data: Buffer }[]): Buffer {
  const cabecera = Buffer.alloc(6 + 16 * entradas.length);
  cabecera.writeUInt16LE(1, 2);
  cabecera.writeUInt16LE(entradas.length, 4);
  let offset = cabecera.length;
  entradas.forEach(({ px, data }, i) => {
    const p = 6 + 16 * i;
    cabecera.writeUInt8(px, p);
    cabecera.writeUInt8(px, p + 1);
    cabecera.writeUInt16LE(1, p + 4);
    cabecera.writeUInt16LE(32, p + 6);
    cabecera.writeUInt32LE(data.length, p + 8);
    cabecera.writeUInt32LE(offset, p + 12);
    offset += data.length;
  });
  return Buffer.concat([cabecera, ...entradas.map((e) => e.data)]);
}

async function main() {
  const pestana: Opciones = { vista: [41, 91, 292], trazo: 14, punto: 38, radio: 52, triangulos: true, marco: false };
  const mini: Opciones = { ...pestana, trazo: 20, punto: 40, triangulos: false };
  const entradas = [
    { px: 16, data: await png(16, mini) },
    { px: 32, data: await png(32, pestana) },
    { px: 48, data: await png(48, pestana) },
  ];
  fs.writeFileSync("app/favicon.ico", ico(entradas));
  // iOS rounds the corners itself.
  fs.writeFileSync("app/apple-icon.png", await png(180, { vista: [-13, -6, 400], trazo: 9, punto: 34, radio: 0, triangulos: true, marco: true }));
}

main();
