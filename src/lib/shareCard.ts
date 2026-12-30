export interface ShareCardData {
  name: string;
  unitName: string;
  district: string;
  points: number;
  level: string;
  streakWeeks: number | null;
  accent: string;
}

function shade(hex: string, amount: number): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return '#17562A';
  const n = parseInt(m[1], 16);
  const mix = (c: number) => Math.round(c * (1 - amount));
  return `rgb(${mix((n >> 16) & 255)}, ${mix((n >> 8) & 255)}, ${mix(n & 255)})`;
}

function fit(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(`${t}...`).width > maxWidth) t = t.slice(0, -1);
  return `${t}...`;
}

/** Draws a 1080x1350 progress card (portrait, fits WhatsApp status and Instagram) and returns it as a PNG. */
export async function renderShareCard(d: ShareCardData): Promise<Blob | null> {
  try {
    await document.fonts?.load('700 40px Inter');
  } catch {
    // The system font is fine as a fallback.
  }
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const font = (w: number, s: number) => `${w} ${s}px Inter, 'Noto Sans Malayalam', system-ui, sans-serif`;

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, d.accent);
  bg.addColorStop(1, shade(d.accent, 0.55));
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Soft light blobs.
  const glow = ctx.createRadialGradient(W * 0.85, H * 0.12, 10, W * 0.85, H * 0.12, 520);
  glow.addColorStop(0, 'rgba(255,255,255,0.28)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
  const glow2 = ctx.createRadialGradient(W * 0.1, H * 0.95, 10, W * 0.1, H * 0.95, 480);
  glow2.addColorStop(0, 'rgba(255,255,255,0.16)');
  glow2.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = font(700, 34);
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('SSF UNIT HUB', 80, 130);

  ctx.fillStyle = '#ffffff';
  ctx.font = font(800, 78);
  ctx.fillText(fit(ctx, d.name, W - 160), 80, 330);
  ctx.font = font(500, 44);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillText(fit(ctx, d.unitName, W - 160), 80, 400);
  ctx.font = font(500, 34);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText(d.district, 80, 452);

  // Points panel.
  const px = 80;
  const py = 540;
  const pw = W - 160;
  const ph = 380;
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.roundRect(px, py, pw, ph, 44);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = font(800, 230);
  ctx.fillText(String(d.points), px + 56, py + 240);
  ctx.font = font(700, 36);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillText('VERIFIED POINTS', px + 60, py + 320);

  // Chips.
  const chips = [`${d.level} level`];
  if (d.streakWeeks && d.streakWeeks > 0) chips.push(`${d.streakWeeks} week streak`);
  let cx = 80;
  ctx.font = font(700, 36);
  for (const label of chips) {
    const w = ctx.measureText(label).width + 72;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(cx, 990, w, 84, 42);
    ctx.fill();
    ctx.fillStyle = shade(d.accent, 0.2);
    ctx.fillText(label, cx + 36, 1046);
    cx += w + 20;
  }

  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = font(500, 34);
  ctx.fillText('Join your unit on SSF Unit Hub', 80, 1230);
  ctx.font = font(700, 40);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(window.location.host, 80, 1288);

  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), 'image/png'));
}

/** Shares the card as an image through the phone share sheet. Saves the PNG when files cannot be shared. */
export async function shareProgressCard(d: ShareCardData): Promise<void> {
  const blob = await renderShareCard(d);
  if (!blob) return;
  const file = new File([blob], 'ssf-progress.png', { type: 'image/png' });
  if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'My SSF progress', text: `${d.points} verified points in ${d.unitName}` });
      return;
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'ssf-progress.png';
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
