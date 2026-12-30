import { useCallback, useEffect, useRef } from 'react';
import { useInView, useRafLoop } from '../../hooks/useMotion';
import { useCanRunHeavyMotion } from '../../lib/motion';
import { useReducedMotion } from '../../hooks/useMotion';
import type { UnitSummary } from '../../types';

const STEP = 32;
const RADIUS = 150;
// The page grid is fixed to the viewport: x from 0, y from -200px (see body::after in index.css).
const PAGE_GRID_Y = -200;
const mod = (n: number) => ((n % STEP) + STEP) % STEP;

function dotFraction(id: string, salt: number): number {
  let h = salt * 2654435761;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return ((h >>> 0) % 10000) / 10000;
}

/**
 * Local pointer overlay. The page grid bends around the pointer and glows green.
 * Listens on its parent (passive, never blocks scrolling). Nothing is drawn at rest. When motion is
 * reduced or the device is low-end only the gradient and dots remain, and no rAF loop runs while off-screen or idle.
 */
export function GraphPaperField({ units }: { units: UnitSummary[] }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const size = useRef({ w: 0, h: 0, dpr: 1 });
  const target = useRef({ x: 0, y: 0, on: false });
  const state = useRef({ x: 0, y: 0, strength: 0 });
  const unitsRef = useRef(units);
  const reduced = useReducedMotion();
  const motion = useCanRunHeavyMotion();
  const live = motion && !reduced;
  const inView = useInView(canvasRef);

  useEffect(() => {
    unitsRef.current = units;
  });

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const { w, h, dpr } = size.current;
    if (!w || !h) return;
    const { x: px, y: py, strength } = state.current;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    if (strength > 0.01) {
      const g = ctx.createRadialGradient(px, py, 0, px, py, RADIUS * 1.3);
      g.addColorStop(0, `rgba(58,177,79,${0.2 * strength})`);
      g.addColorStop(1, 'rgba(58,177,79,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }

    const warp = (x: number, y: number): [number, number] => {
      if (strength <= 0.01) return [x, y];
      const dx = x - px;
      const dy = y - py;
      const d = Math.hypot(dx, dy) || 1;
      const f = Math.exp(-((d / RADIUS) ** 2)) * 16 * strength;
      return [x + (dx / d) * f, y + (dy / d) * f];
    };

    // The page already paints a fixed grid. Drawing a second one here made overlapping grids,
    // so lines only appear as a local bend inside the pointer's radius and nothing is drawn at rest.
    if (strength > 0.01) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(px, py, RADIUS * 1.2, 0, Math.PI * 2);
      ctx.clip();
      ctx.lineWidth = 1;
      ctx.strokeStyle = `rgba(23,86,42,${0.16 * strength})`;
      // Lines sit exactly on the page grid, so only the bend shows and no second grid appears.
      const box = canvas.getBoundingClientRect();
      const ox = mod(-box.left);
      const oy = mod(PAGE_GRID_Y - box.top);
      ctx.beginPath();
      for (let x = ox - STEP; x <= w + STEP; x += STEP) {
        for (let y = -16; y <= h + 16; y += 16) {
          const [wx, wy] = warp(x, y);
          if (y === -16) ctx.moveTo(wx, wy);
          else ctx.lineTo(wx, wy);
        }
      }
      for (let y = oy - STEP; y <= h + STEP; y += STEP) {
        for (let x = -16; x <= w + 16; x += 16) {
          const [wx, wy] = warp(x, y);
          if (x === -16) ctx.moveTo(wx, wy);
          else ctx.lineTo(wx, wy);
        }
      }
      ctx.stroke();
      ctx.restore();
    }

    const list = unitsRef.current.slice(0, 16);
    list.forEach((u, i) => {
      const [dx, dy] = warp(dotFraction(u.id, 1) * w, dotFraction(u.id, 2) * h);
      const near = strength > 0.01 ? Math.exp(-((Math.hypot(dx - px, dy - py) / RADIUS) ** 2)) * strength : 0;
      const dark = document.documentElement.classList.contains('dark');      ctx.fillStyle = i % 2 ? (dark ? '#5AA9E6' : '#175283') : (dark ? '#4CBF68' : '#17562A');
      ctx.globalAlpha = 0.35 + 0.5 * near;
      ctx.beginPath();
      ctx.arc(dx, dy, 3 + 2 * near, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.12 + 0.1 * near;
      ctx.beginPath();
      ctx.arc(dx, dy, 9 + 4 * near, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }, []);

  // Size the canvas to its box and redraw (also covers the static fallback).
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      size.current = { w, h, dpr };
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      draw();
    };
    resize();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    return () => ro.disconnect();
  }, [draw]);

  useEffect(() => {
    draw();
  }, [units, draw]);

  // Pointer tracking on the parent. Passive listeners, so native scrolling is untouched.
  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.parentElement;
    if (!canvas || !host || !live) return;
    const move = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      target.current = { x: e.clientX - r.left, y: e.clientY - r.top, on: true };
    };
    const leave = () => {
      target.current.on = false;
    };
    host.addEventListener('pointermove', move, { passive: true });
    host.addEventListener('pointerdown', move, { passive: true });
    host.addEventListener('pointerleave', leave, { passive: true });
    host.addEventListener('pointerup', leave, { passive: true });
    host.addEventListener('pointercancel', leave, { passive: true });
    return () => {
      host.removeEventListener('pointermove', move);
      host.removeEventListener('pointerdown', move);
      host.removeEventListener('pointerleave', leave);
      host.removeEventListener('pointerup', leave);
      host.removeEventListener('pointercancel', leave);
    };
  }, [live]);

  useRafLoop(
    () => {
      const t = target.current;
      const s = state.current;
      const idle = !t.on && s.strength <= 0.01;
      if (idle) {
        if (s.strength !== 0) {
          s.strength = 0;
          draw();
        }
        return;
      }
      if (t.on) {
        if (s.strength <= 0.01) {
          s.x = t.x;
          s.y = t.y;
        }
        s.x += (t.x - s.x) * 0.25;
        s.y += (t.y - s.y) * 0.25;
        s.strength += (1 - s.strength) * 0.2;
      } else {
        s.strength *= 0.88;
      }
      draw();
    },
    { fps: 30, active: live && inView },
  );

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 h-full w-full"
      style={{
        WebkitMaskImage: 'radial-gradient(ellipse at center, #000 55%, transparent 100%)',
        maskImage: 'radial-gradient(ellipse at center, #000 55%, transparent 100%)',
      }}
    />
  );
}
