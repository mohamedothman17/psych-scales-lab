// OSOM palette report. Run: node hub/tools-palette.mjs
// The palette block in hub.css (between the palette markers) is set by hand from the approved brand boards:
// Faience #0A6E73, Alabaster #F2F1EB, Kohl #0A1314, Ink #0E1A1B, Gold #D6A23C, Carnelian #C2452B.
// This script reads that block and prints every step with its OKLCH values, so changes can be reviewed;
// it never writes to hub.css. Check contrast afterwards with: node hub/tools-contrast.mjs
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const lin = c => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
export function hex2oklch(hex) {
  const [r, g, b] = [1, 3, 5].map(i => lin(parseInt(hex.slice(i, i + 2), 16)));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return { l: L, c: Math.hypot(A, B), h: (Math.atan2(B, A) * 180 / Math.PI + 360) % 360 };
}
export function oklch2rgb(l, c, h) {
  const a = c * Math.cos(h * Math.PI / 180), b = c * Math.sin(h * Math.PI / 180);
  const l_ = l + 0.3963377774 * a + 0.2158037573 * b, m_ = l - 0.1055613458 * a - 0.0638541728 * b, s_ = l - 0.0894841775 * a - 1.291485548 * b;
  const L3 = l_ ** 3, M3 = m_ ** 3, S3 = s_ ** 3;
  return [4.0767416621 * L3 - 3.3077115913 * M3 + 0.2309699292 * S3, -1.2684380046 * L3 + 2.6097574011 * M3 - 0.3413193965 * S3, -0.0041960863 * L3 - 0.7034186147 * M3 + 1.707614701 * S3];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'hub.css'), 'utf8');
  const a = css.indexOf('/* palette:start */'), b = css.indexOf('/* palette:end */');
  if (a < 0 || b < 0) throw new Error('palette markers not found in hub.css');
  for (const [, name, hex] of css.slice(a, b).matchAll(/--([\w-]+):(#[0-9A-Fa-f]{6});/g)) {
    const o = hex2oklch(hex);
    console.log(`${name.padEnd(16)} ${hex}  oklch(${(o.l * 100).toFixed(1)}% ${o.c.toFixed(3)} ${o.h.toFixed(1)})`);
  }
}
