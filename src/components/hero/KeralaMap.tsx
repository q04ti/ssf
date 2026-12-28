import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent as ReactPointerEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, List, Minus, Plus, X } from 'lucide-react';
import { BottomSheet } from '../BottomSheet';
import { useReducedMotion } from '../../hooks/useMotion';
import { COAST_LINES, KERALA_PATH, MAP_H, MAP_W, unitPosition } from '../../lib/keralaGeo';
import { canRunHeavyMotion, haptic } from '../../lib/motion';
import { ui } from '../../lib/ui';
import type { UnitSummary } from '../../types';

const MIN_SCALE = 1;
const MAX_SCALE = 4;
const TABBABLE_DOTS = 12;

interface View {
  s: number;
  x: number;
  y: number;
}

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

/** Simplified Kerala map with one dot per mapped unit. Loaded lazily from HomePage. */
export default function KeralaMap({ units }: { units: UnitSummary[] }) {
  const [view, setView] = useState<View>({ s: 1, x: 0, y: 0 });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ dist: number; moved: boolean } | null>(null);
  const reduced = useReducedMotion();
  const [animate] = useState(canRunHeavyMotion);
  const smooth = animate && !reduced;
  const [busy, setBusy] = useState(false);
  const phone = useIsPhone();

  const dots = useMemo(() => {
    const ranked = [...units].sort((a, b) => b.activity_score - a.activity_score);
    return ranked.flatMap((u, i) => {
      const pos = unitPosition(u.id, u.district);
      return pos ? [{ unit: u, ...pos, tabbable: i < TABBABLE_DOTS }] : [];
    });
  }, [units]);

  const selected = dots.find((d) => d.unit.id === selectedId)?.unit ?? null;
  const dragging = useRef(false);

  const toUser = useCallback((cx: number, cy: number) => {
    const r = svgRef.current!.getBoundingClientRect();
    // viewBox is fitted with xMidYMid meet.
    const k = Math.min(r.width / MAP_W, r.height / MAP_H);
    return { x: (cx - r.left - (r.width - MAP_W * k) / 2) / k, y: (cy - r.top - (r.height - MAP_H * k) / 2) / k, k };
  }, []);

  const zoomAt = useCallback((factor: number, ux: number, uy: number) => {
    setView((v) => {
      const s = Math.min(MAX_SCALE, Math.max(MIN_SCALE, v.s * factor));
      const ratio = s / v.s;
      return clampView({ s, x: ux - (ux - v.x) * ratio, y: uy - (uy - v.y) * ratio });
    });
  }, []);

  function onPointerDown(e: ReactPointerEvent<SVGSVGElement>) {
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    dragging.current = false;
    setBusy(true);
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      gesture.current = { dist: Math.hypot(a.x - b.x, a.y - b.y), moved: true };
    } else {
      gesture.current = { dist: 0, moved: false };
    }
  }

  function onPointerMove(e: ReactPointerEvent<SVGSVGElement>) {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const next = { x: e.clientX, y: e.clientY };
    pointers.current.set(e.pointerId, next);
    const g = gesture.current;
    if (pointers.current.size === 2 && g) {
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (g.dist > 0) {
        const mid = toUser((a.x + b.x) / 2, (a.y + b.y) / 2);
        zoomAt(dist / g.dist, mid.x, mid.y);
      }
      g.dist = dist;
      dragging.current = true;
    } else if (pointers.current.size === 1 && view.s > 1) {
      if (!dragging.current && Math.hypot(next.x - prev.x, next.y - prev.y) < 1) return;
      const k = toUser(0, 0).k;
      dragging.current = true;
      setView((v) => clampView({ ...v, x: v.x + (next.x - prev.x) / k, y: v.y + (next.y - prev.y) / k }));
    }
  }

  function onPointerEnd(e: ReactPointerEvent<SVGSVGElement>) {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2 && gesture.current) gesture.current.dist = 0;
    if (pointers.current.size === 0) setBusy(false);
    if (pointers.current.size === 0) window.setTimeout(() => (dragging.current = false), 0);
  }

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

  const zoomStep = (f: number) => zoomAt(f, MAP_W / 2, MAP_H / 2);
  const dotR = 5.5 / Math.sqrt(view.s);

  return (
    <div className="relative flex h-full flex-col overflow-hidden rounded-2xl border border-ssf-border bg-white/80">
      <div className="flex items-center justify-between gap-2 px-4 pt-3">
        <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-ssf-muted">Units, Kerala</h2>
        <a
          href="#units-directory"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-ssf-green hover:underline"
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
          style={{ touchAction: view.s > 1 ? 'none' : 'pan-y' }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
          onPointerLeave={onPointerEnd}
        >
          <g
            style={{
              transform: `translate(${view.x}px, ${view.y}px) scale(${view.s})`,
              transformOrigin: '0 0',
              transition: smooth && !busy ? 'transform 220ms cubic-bezier(0.22,1,0.36,1)' : undefined,
            }}
          >
            {COAST_LINES.map((d, i) => (
              <path key={i} d={d} fill="none" stroke="#B8DDF5" strokeWidth={1 / view.s} />
            ))}
            <path
              d={KERALA_PATH}
              fill="#EEF8F0"
              stroke="#17562A"
              strokeWidth={1.6 / view.s}
              strokeLinejoin="round"
            />
            {dots.map(({ unit, x, y, tabbable }, i) => {
              const active = unit.id === selectedId;
              const fill = i % 2 ? '#175283' : '#17562A';
              return (
                <g
                  key={unit.id}
                  role="button"
                  tabIndex={tabbable ? 0 : -1}
                  aria-label={`${unit.name}, ${unit.district}`}
                  aria-pressed={active}
                  className="cursor-pointer outline-none [&:focus-visible>circle:first-child]:stroke-ssf-blue [&:focus-visible>circle:first-child]:stroke-[1.5]"
                  onClick={() => select(unit.id)}
                  onKeyDown={(e) => onDotKey(e, unit.id)}
                >
                  <circle cx={x} cy={y} r={Math.max(12 / view.s, dotR * 2)} fill="transparent" stroke="transparent" />
                  <circle cx={x} cy={y} r={dotR * (active ? 2.6 : 1.9)} fill={fill} opacity={active ? 0.2 : 0.14} />
                  <circle cx={x} cy={y} r={dotR * (active ? 1.4 : 1)} fill={fill} stroke="#fff" strokeWidth={1 / view.s} />
                </g>
              );
            })}
          </g>
        </svg>

        <div className="absolute right-3 top-2 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => zoomStep(1.6)}
            disabled={view.s >= MAX_SCALE}
            aria-label="Zoom in"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-ssf-border bg-white text-ssf-ink shadow-sm active:scale-95 disabled:opacity-40"
          >
            <Plus className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => zoomStep(1 / 1.6)}
            disabled={view.s <= MIN_SCALE}
            aria-label="Zoom out"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-ssf-border bg-white text-ssf-ink shadow-sm active:scale-95 disabled:opacity-40"
          >
            <Minus className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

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
                className="-m-2 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ssf-muted hover:bg-ssf-subtle"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <UnitDetails unit={selected} />
          </div>
        )}
      </div>

      {phone && (
        <BottomSheet open={selected !== null} onClose={() => setSelectedId(null)} title={selected?.name ?? 'Unit'}>
          {selected && <UnitDetails unit={selected} />}
        </BottomSheet>
      )}
    </div>
  );
}
