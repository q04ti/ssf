import { useIsDark } from '../../lib/colorScheme';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent as ReactPointerEvent, RefObject } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, List, Minus, Plus, RotateCcw, X } from 'lucide-react';
import { BottomSheet } from '../BottomSheet';
import { useReducedMotion } from '../../hooks/useMotion';
import {
  DISTRICT_LABELS,
  DISTRICT_PATHS,
  MAP_DISTRICTS,
  MAP_H,
  MAP_W,
  OUTLINE_PATH,
  placeUnits,
  type MapDistrict,
} from '../../lib/keralaGeo';
import { haptic, useCanRunHeavyMotion } from '../../lib/motion';
import { ui } from '../../lib/ui';
import type { UnitSummary } from '../../types';

const MIN_SCALE = 1;
const MAX_SCALE = 6;
const TABBABLE_DOTS = 12;
const PULSING_DOTS = 3;
const LABEL_SCALE = 1.8;
const SSF_GREEN = '#17562A';
const SSF_BLUE = '#175283';

interface View {
  s: number;
  x: number;
  y: number;
}

const HOME_VIEW: View = { s: 1, x: 0, y: 0 };

function clampView(v: View): View {
  const s = Math.min(MAX_SCALE, Math.max(MIN_SCALE, v.s));
  return {
    s,
    x: Math.min(0, Math.max(MAP_W * (1 - s), v.x)),
    y: Math.min(0, Math.max(MAP_H * (1 - s), v.y)),
  };
}

function useIsPhone(): boolean {
  const [phone, setPhone] = useState(() => typeof window !== 'undefined' && window.matchMedia('(max-width: 639px)').matches);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)');
    const on = () => setPhone(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return phone;
}

/* ------------------------------------------------------------------------------------------
 * Gesture handling. Everything that moves the view lives in this hook: drag, pinch, inertia,
 * double-tap zoom and the programmatic zoom and reset used by the buttons. The component only
 * spreads `handlers` on the svg and reads `view`, `tween`, `dragging` and `touchAction`.
 * ---------------------------------------------------------------------------------------- */

const TAP_MAX_MS = 300;
const TAP_MAX_MOVE = 10;
const DOUBLE_TAP_MS = 320;
const DOUBLE_TAP_DIST = 32;
const INERTIA_MIN_SPEED = 0.04; // map units per ms
const INERTIA_STOP_SPEED = 0.008;
const INERTIA_FRICTION = 0.92; // per 16 ms

interface Gestures {
  view: View;
  /** True while the view should animate to its new value (buttons, reset, double tap). */
  tween: boolean;
  /** True while a drag or pinch is in progress, and for one tick afterwards, so clicks can be ignored. */
  dragging: RefObject<boolean>;
  touchAction: 'pan-y' | 'none';
  /** True while one-finger touch panning is switched on (zoomed in and activated by a tap). */
  panActive: boolean;
  /** Releases one-finger panning so the page scrolls over the map again. */
  deactivate: () => void;
  handlers: {
    onPointerDown: (e: ReactPointerEvent<SVGSVGElement>) => void;
    onPointerMove: (e: ReactPointerEvent<SVGSVGElement>) => void;
    onPointerUp: (e: ReactPointerEvent<SVGSVGElement>) => void;
    onPointerCancel: (e: ReactPointerEvent<SVGSVGElement>) => void;
    onPointerLeave: (e: ReactPointerEvent<SVGSVGElement>) => void;
  };
  zoomBy: (factor: number) => void;
  reset: () => void;
}

function useMapGestures(svgRef: RefObject<SVGSVGElement | null>, allowInertia: boolean): Gestures {
  const [view, setView] = useState<View>(HOME_VIEW);
  const [tween, setTween] = useState(false);
  const [active, setActive] = useState(false);
  const viewRef = useRef<View>(HOME_VIEW);
  const pointers = useRef(new Map<number, { x: number; y: number; downX: number; downY: number; downT: number }>());
  const pinchDist = useRef(0);
  const pinchMid = useRef<{ x: number; y: number } | null>(null);
  const dragging = useRef(false);
  const velocity = useRef({ x: 0, y: 0, t: 0 });
  const lastTap = useRef({ t: 0, x: 0, y: 0 });
  const raf = useRef(0);

  const commit = useCallback((next: View, animated = false) => {
    const c = clampView(next);
    viewRef.current = c;
    if (c.s <= 1) setActive(false);
    setTween(animated);
    setView(c);
  }, []);

  const stopInertia = useCallback(() => {
    if (raf.current) cancelAnimationFrame(raf.current);
    raf.current = 0;
  }, []);

  useEffect(() => stopInertia, [stopInertia]);

  const panActive = active && view.s > 1;

  // While one-finger panning is on, a tap outside the map or Escape hands scrolling back to the page.
  useEffect(() => {
    if (!panActive) return;
    const onDown = (e: PointerEvent) => {
      const box = svgRef.current?.parentElement;
      if (box && e.target instanceof Node && !box.contains(e.target)) setActive(false);
    };
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') setActive(false);
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [panActive, svgRef]);

  // With touch-action pan-y the browser could scroll the page under a two finger gesture, so block that.
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length >= 2 && e.cancelable) e.preventDefault();
    };
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    return () => el.removeEventListener('touchmove', onTouchMove);
  }, [svgRef]);

  /** Client pixels to map units, plus the px per map unit factor. The viewBox is fitted with xMidYMid meet. */
  const toUser = useCallback(
    (cx: number, cy: number) => {
      const r = svgRef.current!.getBoundingClientRect();
      const k = Math.min(r.width / MAP_W, r.height / MAP_H);
      return { x: (cx - r.left - (r.width - MAP_W * k) / 2) / k, y: (cy - r.top - (r.height - MAP_H * k) / 2) / k, k };
    },
    [svgRef],
  );

  const zoomAt = useCallback(
    (factor: number, ux: number, uy: number, animated = false) => {
      const v = viewRef.current;
      const s = Math.min(MAX_SCALE, Math.max(MIN_SCALE, v.s * factor));
      const ratio = s / v.s;
      commit({ s, x: ux - (ux - v.x) * ratio, y: uy - (uy - v.y) * ratio }, animated);
    },
    [commit],
  );

  const startInertia = useCallback(() => {
    let { x: vx, y: vy } = velocity.current;
    if (!allowInertia || Math.hypot(vx, vy) < INERTIA_MIN_SPEED) return;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(32, now - last);
      last = now;
      const decay = Math.pow(INERTIA_FRICTION, dt / 16);
      vx *= decay;
      vy *= decay;
      const cur = viewRef.current;
      const next = clampView({ ...cur, x: cur.x + vx * dt, y: cur.y + vy * dt });
      if (next.x === cur.x) vx = 0;
      if (next.y === cur.y) vy = 0;
      commit(next);
      raf.current = Math.hypot(vx, vy) > INERTIA_STOP_SPEED ? requestAnimationFrame(step) : 0;
    };
    raf.current = requestAnimationFrame(step);
  }, [allowInertia, commit]);

  const onPointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    stopInertia();
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY, downX: e.clientX, downY: e.clientY, downT: e.timeStamp });
    dragging.current = false;
    velocity.current = { x: 0, y: 0, t: e.timeStamp };
    setTween(false);
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinchDist.current = Math.hypot(a.x - b.x, a.y - b.y);
      pinchMid.current = toUser((a.x + b.x) / 2, (a.y + b.y) / 2);
    }
  };

  const onPointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const next = { ...prev, x: e.clientX, y: e.clientY };
    pointers.current.set(e.pointerId, next);
    const v = viewRef.current;
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const mid = toUser((a.x + b.x) / 2, (a.y + b.y) / 2);
      const from = pinchMid.current ?? mid;
      if (pinchDist.current > 0) {
        // Keep the map point that was under the previous midpoint under the new midpoint: zoom and two finger pan.
        const sc = Math.min(MAX_SCALE, Math.max(MIN_SCALE, v.s * (dist / pinchDist.current)));
        const ratio = sc / v.s;
        commit({ s: sc, x: mid.x - (from.x - v.x) * ratio, y: mid.y - (from.y - v.y) * ratio });
      }
      pinchMid.current = mid;
      pinchDist.current = dist;
      dragging.current = true;
    } else if (pointers.current.size === 1 && v.s > 1 && (e.pointerType !== 'touch' || active)) {
      const dx = next.x - prev.x;
      const dy = next.y - prev.y;
      if (!dragging.current && Math.hypot(dx, dy) < 1) return;
      const k = toUser(0, 0).k;
      dragging.current = true;
      const dt = Math.max(1, e.timeStamp - velocity.current.t);
      velocity.current = {
        x: 0.7 * (dx / k / dt) + 0.3 * velocity.current.x,
        y: 0.7 * (dy / k / dt) + 0.3 * velocity.current.y,
        t: e.timeStamp,
      };
      commit({ ...v, x: v.x + dx / k, y: v.y + dy / k });
    }
  };

  const release = (e: ReactPointerEvent<SVGSVGElement>, cancelled: boolean) => {
    const p = pointers.current.get(e.pointerId);
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) {
      pinchDist.current = 0;
      pinchMid.current = null;
    }
    if (pointers.current.size > 0 || !p) return;

    const wasDrag = dragging.current;
    window.setTimeout(() => (dragging.current = false), 0);
    if (cancelled) return;

    if (wasDrag) {
      // A one finger drag that ends with speed keeps gliding. A pinch end does not.
      if (e.timeStamp - velocity.current.t < 80) startInertia();
      return;
    }

    // Tap detection, used for double-tap zoom. Taps on dots are left to the dot's own click handler.
    const moved = Math.hypot(e.clientX - p.downX, e.clientY - p.downY);
    const onDot = (e.target as Element).closest('[data-map-dot]') !== null;
    if (moved > TAP_MAX_MOVE || e.timeStamp - p.downT > TAP_MAX_MS || onDot) return;
    const prevTap = lastTap.current;
    const isDouble = e.timeStamp - prevTap.t < DOUBLE_TAP_MS && Math.hypot(e.clientX - prevTap.x, e.clientY - prevTap.y) < DOUBLE_TAP_DIST;
    if (isDouble) {
      lastTap.current = { t: 0, x: 0, y: 0 };
      if (viewRef.current.s > 1.2) commit(HOME_VIEW, true);
      else {
        const u = toUser(e.clientX, e.clientY);
        zoomAt(2.4, u.x, u.y, true);
      }
    } else {
      lastTap.current = { t: e.timeStamp, x: e.clientX, y: e.clientY };
      // A tap on the zoomed map switches on one-finger panning for touch. Mouse and pen always pan.
      if (e.pointerType === 'touch' && viewRef.current.s > 1) setActive(true);
    }
  };

  return {
    view,
    tween,
    dragging,
    // The page keeps vertical scrolling over the map until the user taps the zoomed map to activate panning.
    // Two finger pinch is delivered as pointer events either way.
    touchAction: panActive ? 'none' : 'pan-y',
    panActive,
    deactivate: () => setActive(false),
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: (e) => release(e, false),
      onPointerCancel: (e) => release(e, true),
      onPointerLeave: (e) => release(e, true),
    },
    zoomBy: (factor) => {
      stopInertia();
      zoomAt(factor, MAP_W / 2, MAP_H / 2, true);
    },
    reset: () => {
      stopInertia();
      commit(HOME_VIEW, true);
    },
  };
}

/* ------------------------------------------------------------------------------------------ */

function safeColour(c: string | null | undefined): string {
  return c && /^#[0-9a-f]{6}$/i.test(c) ? c : SSF_GREEN;
}

function UnitDetails({ unit }: { unit: UnitSummary }) {
  return (
    <>
      <p className="text-sm text-ssf-muted">{unit.district}</p>
      <dl className="mt-3 flex gap-6 border-t border-ssf-divider pt-3">
        <div>
          <dd className="text-2xl font-bold tabular-nums text-ssf-green">{unit.activity_score}</dd>
          <dt className="text-xs text-ssf-muted">pts this month</dt>
        </div>
        <div>
          <dd className="text-2xl font-bold tabular-nums text-ssf-blue">{unit.member_count}</dd>
          <dt className="text-xs text-ssf-muted">members</dt>
        </div>
      </dl>
      <Link to={`/u/${unit.slug}`} className={`${ui.btnPrimary} mt-4 w-full`}>
        Open unit <ArrowRight className="ml-1.5 h-4 w-4" aria-hidden="true" />
      </Link>
    </>
  );
}

const zoomBtn =
  'inline-flex h-11 w-11 items-center justify-center rounded-full border border-ssf-border bg-white text-ssf-ink shadow-sm active:scale-95 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ssf-green focus-visible:ring-offset-2';

/** Kerala district map with one dot per mapped unit. Loaded lazily from HomePage. */
export default function KeralaMap({ units }: { units: UnitSummary[] }) {
  const dark = useIsDark();
  const GREEN = dark ? '#4CBF68' : SSF_GREEN;
  const BLUE = dark ? '#5AA9E6' : SSF_BLUE;
  const svgRef = useRef<SVGSVGElement>(null);
  const reduced = useReducedMotion();
  const animate = useCanRunHeavyMotion();
  const smooth = animate && !reduced;
  const { view, tween, dragging, touchAction, panActive, deactivate, handlers, zoomBy, reset } = useMapGestures(svgRef, smooth);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoverDistrict, setHoverDistrict] = useState<MapDistrict | null>(null);
  const phone = useIsPhone();

  const { dots, unmapped } = useMemo(() => {
    const positions = placeUnits(units);
    const ranked = [...units].sort((a, b) => b.activity_score - a.activity_score);
    const mapped = ranked.flatMap((u, i) => {
      const pos = positions.get(u.id);
      return pos ? [{ unit: u, ...pos, tabbable: i < TABBABLE_DOTS, rank: i, nearest: Infinity }] : [];
    });
    // Distance to the closest other dot, so transparent hit circles never swallow a neighbour.
    for (const a of mapped) {
      for (const b of mapped) {
        if (a !== b) a.nearest = Math.min(a.nearest, Math.hypot(a.x - b.x, a.y - b.y));
      }
    }
    const ids = new Set(mapped.map((d) => d.unit.id));
    return { dots: mapped, unmapped: ranked.filter((u) => !ids.has(u.id)) };
  }, [units]);

  const selected = units.find((u) => u.id === selectedId) ?? null;
  const selectedColour = safeColour(selected?.theme_colour);
  const selectedDistrict = selected && selected.district in DISTRICT_PATHS ? (selected.district as MapDistrict) : null;

  function select(id: string) {
    if (dragging.current) return;
    haptic(8);
    setSelectedId(id);
  }

  function onDotKey(e: KeyboardEvent<SVGGElement>, id: string) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      select(id);
    }
  }

  const s = view.s;
  const dotR = 4.5 / Math.sqrt(s);

  return (
    <div className="relative flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-ssf-border bg-white bg-[linear-gradient(100deg,rgba(184,221,245,0.3),rgba(255,255,255,0)_40%)]">
      <div className="flex items-center justify-between gap-2 px-4 pt-3">
        <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-ssf-muted">Units, Kerala</h2>
        <a
          href="#units-directory"
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md text-sm font-semibold text-ssf-green hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ssf-green focus-visible:ring-offset-2"
        >
          <List className="h-4 w-4" aria-hidden="true" />
          View as list
        </a>
      </div>

      <div className="relative min-h-0 flex-1">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${MAP_W} ${MAP_H}`}
          preserveAspectRatio="xMidYMid meet"
          role="group"
          aria-label={`Map of Kerala with ${dots.length} unit${dots.length === 1 ? '' : 's'}. Use the list view for every unit.`}
          className="absolute inset-0 h-full w-full select-none"
          style={{ touchAction }}
          {...handlers}
          onDoubleClick={(e) => e.preventDefault()}
        >
          <g
            style={{
              transform: `translate(${view.x}px, ${view.y}px) scale(${s})`,
              transformOrigin: '0 0',
              transition: smooth && tween ? 'transform 260ms cubic-bezier(0.22,1,0.36,1)' : undefined,
            }}
          >
            <g aria-hidden="true">
              {MAP_DISTRICTS.map((d) => (
                <path
                  key={d}
                  d={DISTRICT_PATHS[d]}
                  className="fill-ssf-card"
                  stroke="#BFE5C6"
                  strokeWidth={0.7 / s}
                  strokeLinejoin="round"
                  onPointerEnter={(e) => e.pointerType !== 'touch' && setHoverDistrict(d)}
                  onPointerLeave={() => setHoverDistrict(null)}
                />
              ))}
              {hoverDistrict && hoverDistrict !== selectedDistrict && (
                <path d={DISTRICT_PATHS[hoverDistrict]} fill={GREEN} fillOpacity={0.1} pointerEvents="none" />
              )}
              {selectedDistrict && (
                <path d={DISTRICT_PATHS[selectedDistrict]} fill={selectedColour} fillOpacity={0.18} pointerEvents="none" />
              )}
              <path
                d={OUTLINE_PATH}
                fill="none"
                stroke={GREEN}
                strokeWidth={1.4 / s}
                strokeLinecap="round"
                strokeLinejoin="round"
                pointerEvents="none"
              />
            </g>

            <g aria-hidden="true" pointerEvents="none" style={{ opacity: s >= LABEL_SCALE ? 1 : 0, transition: 'opacity 200ms' }}>
              {MAP_DISTRICTS.map((d) => (
                <text
                  key={d}
                  x={DISTRICT_LABELS[d][0]}
                  y={DISTRICT_LABELS[d][1]}
                  textAnchor="middle"
                  fontSize={7 / Math.sqrt(s)}
                  fontWeight={600}
                  className="fill-ssf-muted stroke-ssf-card"
                  strokeWidth={2 / s}
                  paintOrder="stroke"
                >
                  {d}
                </text>
              ))}
            </g>

            {dots.map(({ unit, x, y, tabbable, rank, nearest }, i) => {
              const active = unit.id === selectedId;
              const fill = active ? selectedColour : i % 2 ? BLUE : GREEN;
              return (
                <g
                  key={unit.id}
                  data-map-dot
                  role="button"
                  tabIndex={tabbable ? 0 : -1}
                  aria-label={`${unit.name}, ${unit.district}`}
                  aria-pressed={active}
                  className="cursor-pointer outline-none [&:focus-visible>circle:nth-child(3)]:stroke-ssf-blue [&:focus-visible>circle:nth-child(3)]:stroke-[1.5]"
                  onClick={() => select(unit.id)}
                  onKeyDown={(e) => onDotKey(e, unit.id)}
                >
                  <circle cx={x} cy={y} r={Math.max(Math.min(20 / s, nearest / 2), dotR * 1.2)} fill="transparent" stroke="transparent" />
                  {smooth && (active || rank < PULSING_DOTS) ? (
                    <circle className="ssf-map-pulse" cx={x} cy={y} r={dotR * 1.6} fill={fill} pointerEvents="none" />
                  ) : (
                    <circle cx={x} cy={y} r={dotR * (active ? 2.4 : 1.7)} fill={fill} opacity={active ? 0.2 : 0.14} pointerEvents="none" />
                  )}
                  <circle cx={x} cy={y} r={dotR * (active ? 1.4 : 1)} fill={fill} className="stroke-ssf-card" strokeWidth={1 / s} />
                </g>
              );
            })}
          </g>
        </svg>

        <div className="absolute right-3 top-2 flex flex-col gap-2">
          <button type="button" onClick={() => zoomBy(1.6)} disabled={s >= MAX_SCALE} aria-label="Zoom in" className={zoomBtn}>
            <Plus className="h-5 w-5" aria-hidden="true" />
          </button>
          <button type="button" onClick={() => zoomBy(1 / 1.6)} disabled={s <= MIN_SCALE} aria-label="Zoom out" className={zoomBtn}>
            <Minus className="h-5 w-5" aria-hidden="true" />
          </button>
          <button type="button" onClick={reset} disabled={s <= MIN_SCALE} aria-label="Reset map view" className={zoomBtn}>
            <RotateCcw className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {panActive && (
          <button
            type="button"
            onClick={deactivate}
            aria-label="Done moving the map. Scroll the page again."
            className="absolute left-3 top-2 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-ssf-green px-5 text-sm font-semibold text-white shadow-sm active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ssf-green focus-visible:ring-offset-2"
          >
            Done
          </button>
        )}
        {phone && s > 1 && !panActive && (
          <p className="pointer-events-none absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-xs font-medium text-ssf-muted shadow-sm">
            Tap the map to move it
          </p>
        )}

        {dots.length === 0 && (
          <p className="absolute inset-x-4 bottom-4 text-center text-sm text-ssf-muted">
            No units are placed on the map yet. Use the list view.
          </p>
        )}

        {selected && !phone && (
          <div
            role="region"
            aria-label={`Selected unit: ${selected.name}`}
            className="ssf-sheet absolute inset-x-3 bottom-3 rounded-2xl border border-ssf-border bg-white p-4 shadow-lg"
          >
            <div className="flex items-start justify-between gap-2">
              <h3 className="min-w-0 break-words text-lg font-bold text-ssf-ink">{selected.name}</h3>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                aria-label="Close unit card"
                className="-m-2 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ssf-muted hover:bg-ssf-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ssf-green"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <UnitDetails unit={selected} />
          </div>
        )}
      </div>

      {unmapped.length > 0 && (
        <div className="min-w-0 border-t border-ssf-divider px-4 pb-2 pt-2">
          <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-ssf-muted">More units</h3>
          <ul className="mt-1 flex max-h-28 min-w-0 flex-wrap gap-x-2 overflow-y-auto">
            {unmapped.map((u) => (
              <li key={u.id} className="min-w-0 max-w-full">
                <Link
                  to={`/u/${u.slug}`}
                  className="inline-flex min-h-[44px] max-w-full items-center truncate rounded-md px-1 text-sm font-semibold text-ssf-blue hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ssf-green"
                >
                  <span className="truncate">{u.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {phone && (
        <BottomSheet open={selected !== null} onClose={() => setSelectedId(null)} title={selected?.name ?? 'Unit'}>
          {selected && <UnitDetails unit={selected} />}
        </BottomSheet>
      )}
    </div>
  );
}
