import type { KeralaDistrict } from '../types';

/** Map space is a 300 x 520 box. North-west is the top left, the southern tip is bottom right. */
export const MAP_W = 300;
export const MAP_H = 520;

/** West (Arabian Sea) coast, north to south. */
const WEST: [number, number][] = [
  [78, 18], [84, 70], [96, 120], [108, 170], [122, 225], [138, 280], [158, 335], [180, 390], [204, 440], [228, 490],
];
/** East edge (Western Ghats), north to south. Same y values as WEST. */
const EAST: [number, number][] = [
  [100, 18], [132, 70], [178, 120], [208, 170], [226, 225], [232, 280], [230, 335], [236, 390], [246, 440], [250, 490],
];
const TIP: [number, number] = [240, 508];

function smooth(points: [number, number][], move: boolean): string {
  // Catmull-Rom to cubic Bezier.
  let d = '';
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    if (i === 0) d += `${move ? 'M' : 'L'}${p1[0]} ${p1[1]} `;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0]} ${p2[1]} `;
  }
  return d;
}

const eastReversed = [...EAST].reverse();

/** Simplified, hand-drawn Kerala silhouette: wide north-centre, narrow southern tail. */
export const KERALA_PATH = `${smooth([...WEST, TIP, ...eastReversed, WEST[0]], true)}Z`;

/** Faint offshore coast lines that echo the shoreline. */
export const COAST_LINES: string[] = [-14, -26].map((dx) =>
  smooth(WEST.map(([x, y]) => [x + dx, y + 4] as [number, number]), true).trim(),
);

function edgeX(edge: [number, number][], y: number): number {
  for (let i = 0; i < edge.length - 1; i++) {
    const [x0, y0] = edge[i];
    const [x1, y1] = edge[i + 1];
    if (y >= y0 && y <= y1) return x0 + ((x1 - x0) * (y - y0)) / (y1 - y0);
  }
  return edge[edge.length - 1][0];
}

/** Anchor per district: y position and fraction across the strip (0 coast, 1 Ghats). */
const ANCHORS: Record<Exclude<KeralaDistrict, 'Other'>, { y: number; f: number }> = {
  Kasaragod: { y: 48, f: 0.45 },
  Kannur: { y: 100, f: 0.5 },
  Wayanad: { y: 148, f: 0.85 },
  Kozhikode: { y: 165, f: 0.3 },
  Malappuram: { y: 210, f: 0.4 },
  Palakkad: { y: 255, f: 0.72 },
  Thrissur: { y: 282, f: 0.3 },
  Ernakulam: { y: 330, f: 0.3 },
  Idukki: { y: 345, f: 0.8 },
  Alappuzha: { y: 368, f: 0.12 },
  Kottayam: { y: 388, f: 0.5 },
  Kollam: { y: 432, f: 0.45 },
  Thiruvananthapuram: { y: 472, f: 0.5 },
};

function hash(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

/** Map position for a unit, or null when its district is not mapped (for example 'Other'). */
export function unitPosition(id: string, district: string): { x: number; y: number } | null {
  const a = (ANCHORS as Record<string, { y: number; f: number } | undefined>)[district];
  if (!a) return null;
  const y = Math.min(488, Math.max(24, a.y + (hash(id + 'y') - 0.5) * 24));
  const f = Math.min(0.9, Math.max(0.1, a.f + (hash(id + 'x') - 0.5) * 0.3));
  const w = edgeX(WEST, y);
  const e = edgeX(EAST, y);
  return { x: w + (e - w) * f, y };
}
