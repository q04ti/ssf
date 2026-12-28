// Generates PWA icons from public/favicon.png (512 source). Run: npm run icons:generate
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(root, 'public', 'favicon.png');
const out = (p) => path.join(root, 'public', p);
const WHITE = { r: 255, g: 255, b: 255, alpha: 1 };

// Opaque white square with the logo scaled to `ratio` of the canvas, centered.
async function render(size, ratio, file) {
  const inner = Math.round(size * ratio);
  const logo = await sharp(src).resize(inner, inner, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 0 }, kernel: 'lanczos3' }).toBuffer();
  await sharp({ create: { width: size, height: size, channels: 3, background: WHITE } })
    .composite([{ input: logo, gravity: 'center' }])
    .removeAlpha()
    .png()
    .toFile(out(file));
}

await render(192, 0.9, 'icons/icon-192.png');
await render(512, 0.9, 'icons/icon-512.png');
// Maskable: logo inside the central 60% safe zone.
await render(512, 0.6, 'icons/maskable-512.png');
// iOS needs an opaque square, it applies its own rounding.
await render(180, 0.86, 'apple-touch-icon.png');
console.log('icons generated');
