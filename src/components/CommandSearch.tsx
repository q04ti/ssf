import { t } from '../lib/i18n';
import { Calendar, ChevronRight, Clock, FileText, MapPin, Search, Trophy, Users, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent, ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import { useGlassGlow } from '../hooks/useGlassGlow';
import { api } from '../lib/api';
import { prefetchUnitRoutes } from '../lib/prefetch';
import { addRecentSearch, getRecentSearches } from '../lib/commandSearch';
import type { Circular, Program, UnitSummary } from '../types';

interface SearchItem {
  id: string;
  label: string;
  hint?: string;
  to: string;
  icon: LucideIcon;
  /** Jump links render as chips instead of rows. */
  chip?: boolean;
}

interface Section {
  title: string;
  items: SearchItem[];
}

const CACHE_MS = 60_000;
const MAX_PER_GROUP = 5;
const FOCUSABLE = 'button:not([disabled]), input, [href], [tabindex]:not([tabindex="-1"])';

let unitsCache: { at: number; data: UnitSummary[] } | null = null;
const unitContentCache = new Map<string, { at: number; programs: Program[]; circulars: Circular[] }>();

async function loadUnits(): Promise<UnitSummary[]> {
  if (unitsCache && Date.now() - unitsCache.at < CACHE_MS) return unitsCache.data;
  const data = await api.getPublicUnits();
  unitsCache = { at: Date.now(), data };
  return data;
}

async function loadUnitContent(unitId: string) {
  const hit = unitContentCache.get(unitId);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit;
  const [programs, circulars] = await Promise.all([
    api.listProgramsForUnit(unitId).catch(() => [] as Program[]),
    api.getCircularsForUnit(unitId).catch(() => [] as Circular[]),
  ]);
  const entry = { at: Date.now(), programs, circulars };
  unitContentCache.set(unitId, entry);
  return entry;
}

function highlight(text: string, query: string): ReactNode {
  const q = query.trim();
  if (!q) return text;
  const at = text.toLowerCase().indexOf(q.toLowerCase());
  if (at < 0) return text;
  return (
    <>
      {text.slice(0, at)}
      <mark className="bg-transparent font-bold text-ssf-green">{text.slice(at, at + q.length)}</mark>
      {text.slice(at + q.length)}
    </>
  );
}

/**
 * Command search dialog. Full-screen sheet on phones, centred dialog from sm up.
 * Searches public units everywhere, and programs and circulars of the unit being viewed.
 * Combobox pattern: the input keeps focus, arrow keys move aria-activedescendant, Enter opens.
 */
export default function CommandSearch({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const slug = /^\/u\/([^/]+)/.exec(pathname)?.[1] ?? null;
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [units, setUnits] = useState<UnitSummary[]>([]);
  const [content, setContent] = useState<{ programs: Program[]; circulars: Circular[] }>({ programs: [], circulars: [] });
  const [recent] = useState(getRecentSearches);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listboxId = useId();
  useGlassGlow(dialogRef);

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const html = document.documentElement;
    const previousOverflow = html.style.overflowY;
    html.style.overflowY = 'hidden';
    inputRef.current?.focus();
    return () => {
      html.style.overflowY = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    void loadUnits()
      .then((list) => {
        if (!cancelled) setUnits(list);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const currentUnit = useMemo(() => units.find((u) => u.slug === slug) ?? null, [units, slug]);
  const currentUnitId = currentUnit?.id ?? null;

  useEffect(() => {
    if (!currentUnitId) return;
    let cancelled = false;
    void loadUnitContent(currentUnitId).then((entry) => {
      if (!cancelled) setContent({ programs: entry.programs, circulars: entry.circulars });
    });
    return () => {
      cancelled = true;
    };
  }, [currentUnitId]);

  const sections = useMemo<Section[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      const out: Section[] = [];
      if (recent.length > 0) {
        out.push({
          title: 'Recent',
          items: recent.map((r, i) => ({ id: `recent-${i}`, label: r.label, to: r.to, icon: Clock })),
        });
      }
      const jump: SearchItem[] = [{ id: 'jump-units', label: 'Find units', to: '/units', icon: Users, chip: true }];
      if (slug) {
        const base = `/u/${slug}`;
        jump.push(
          { id: 'jump-programs', label: t('Programs'), to: `${base}/programs`, icon: Calendar, chip: true },
          { id: 'jump-circulars', label: t('Circulars'), to: `${base}/circulars`, icon: FileText, chip: true },
          { id: 'jump-calendar', label: t('Calendar'), to: `${base}/calendar`, icon: Calendar, chip: true },
          { id: 'jump-leaderboard', label: t('Leaderboard'), to: `${base}/leaderboard`, icon: Trophy, chip: true },
        );
      }
      out.push({ title: 'Jump to', items: jump });
      return out;
    }
    const out: Section[] = [];
    const unitItems = units
      .filter((u) => [u.name, u.district, u.division ?? ''].some((v) => v.toLowerCase().includes(q)))
      .slice(0, MAX_PER_GROUP)
      .map((u) => ({
        id: `unit-${u.id}`,
        label: u.name,
        hint: u.district,
        to: `/u/${u.slug}`,
        icon: Users,
      }));
    if (unitItems.length) out.push({ title: 'Units', items: unitItems });
    if (slug) {
      const programItems = content.programs
        .filter((p) => [p.title, p.venue, p.category].some((v) => (v ?? '').toLowerCase().includes(q)))
        .slice(0, MAX_PER_GROUP)
        .map((p) => ({
          id: `program-${p.id}`,
          label: p.title,
          hint: p.venue,
          to: `/u/${slug}/programs/${p.id}`,
          icon: MapPin,
        }));
      if (programItems.length) out.push({ title: t('Programs'), items: programItems });
      const circularItems = content.circulars
        .filter((c) => [c.title, c.category].some((v) => (v ?? '').toLowerCase().includes(q)))
        .slice(0, MAX_PER_GROUP)
        .map((c) => ({
          id: `circular-${c.id}`,
          label: c.title,
          hint: c.category,
          to: `/u/${slug}/circulars`,
          icon: FileText,
        }));
      if (circularItems.length) out.push({ title: t('Circulars'), items: circularItems });
    }
    return out;
  }, [query, units, content, slug, recent]);

  const flat = useMemo(() => sections.flatMap((s) => s.items), [sections]);
  const activeIndex = flat.length === 0 ? -1 : Math.min(active, flat.length - 1);
  const activeId = activeIndex >= 0 ? `${listboxId}-${activeIndex}` : undefined;

  useEffect(() => {
    if (!activeId) return;
    document.getElementById(activeId)?.scrollIntoView({ block: 'nearest' });
  }, [activeId]);

  const choose = useCallback(
    (item: SearchItem) => {
      if (!item.chip) addRecentSearch({ label: item.label, to: item.to });
      onClose();
      navigate(item.to);
    },
    [navigate, onClose],
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      const dialog = dialogRef.current;
      if (event.key !== 'Tab' || !dialog) return;
      const nodes = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (nodes.length === 0) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      const current = document.activeElement;
      if (event.shiftKey && (current === first || !dialog.contains(current))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (current === last || !dialog.contains(current))) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const onInputKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown' && flat.length > 0) {
      event.preventDefault();
      setActive((activeIndex + 1) % flat.length);
    } else if (event.key === 'ArrowUp' && flat.length > 0) {
      event.preventDefault();
      setActive((activeIndex - 1 + flat.length) % flat.length);
    } else if (event.key === 'Enter' && activeIndex >= 0) {
      event.preventDefault();
      choose(flat[activeIndex]);
    }
  };

  const hasQuery = query.trim().length > 0;
  let optionIndex = -1;

  return createPortal(
    <div className="fixed inset-0 z-50 sm:flex sm:items-start sm:justify-center sm:px-4 sm:pt-[12vh]">
      <div aria-hidden="true" className="ssf-sheet-backdrop absolute inset-0 hidden bg-ssf-ink/40 sm:block" onMouseDown={onClose} />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={t('Search')}
        className="ssf-glass ssf-sheet relative flex h-[100dvh] w-full flex-col sm:h-auto sm:max-h-[min(34rem,72dvh)] sm:max-w-xl sm:rounded-2xl sm:border sm:border-ssf-border sm:[--glass-shadow:0_24px_60px_-20px_rgba(17,24,39,0.35)]"
      >
        <div className="flex items-center gap-2 border-b border-ssf-border px-3 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))] sm:pt-2">
          <Search className="ml-1 h-5 w-5 shrink-0 text-ssf-green" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            inputMode="search"
            autoCapitalize="none"
            aria-expanded={flat.length > 0}
            aria-controls={listboxId}
            aria-activedescendant={activeId}
            aria-autocomplete="list"
            aria-label="Search units, programs and circulars"
            placeholder="Search units, programs..."
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={onInputKeyDown}
            className="min-h-[44px] min-w-0 flex-1 bg-transparent text-base text-ssf-ink placeholder:text-ssf-muted/70 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="inline-flex h-11 min-w-[44px] items-center justify-center gap-1 rounded-xl px-2 text-xs font-semibold text-ssf-muted hover:bg-ssf-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ssf-green"
          >
            <X className="h-5 w-5 sm:hidden" aria-hidden="true" />
            <kbd className="hidden rounded-md border border-ssf-border bg-white px-1.5 py-0.5 font-sans sm:inline">esc</kbd>
          </button>
        </div>

        <div id={listboxId} role="listbox" aria-label={hasQuery ? 'Search results' : 'Recent searches and shortcuts'} className="flex-1 overflow-y-auto overscroll-contain px-2 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
          {sections.map((section) => (
            <div key={section.title} role="group" aria-label={section.title} className="mb-2">
              <p aria-hidden="true" className="px-3 pb-1 pt-2 text-[11px] font-bold uppercase tracking-[0.14em] text-ssf-muted">
                {section.title}
              </p>
              <div className={section.items[0]?.chip ? 'flex flex-wrap gap-2 px-3' : ''}>
                {section.items.map((item) => {
                  optionIndex += 1;
                  const index = optionIndex;
                  const isActive = index === activeIndex;
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.id}
                      id={`${listboxId}-${index}`}
                      role="option"
                      aria-selected={isActive}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => choose(item)}
                      onMouseMove={() => {
                        setActive(index);
                        const m = /^\/u\/([^/]+)/.exec(item.to);
                        if (m) prefetchUnitRoutes(m[1]);
                      }}
                      className={
                        item.chip
                          ? `inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold text-ssf-green ${
                              isActive ? 'border-ssf-green bg-ssf-green-tint' : 'border-ssf-green-border bg-white'
                            }`
                          : `flex min-h-[48px] cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 ${
                              isActive ? 'border-ssf-green-border bg-ssf-green-tint' : 'border-transparent'
                            }`
                      }
                    >
                      <Icon className={`h-4 w-4 shrink-0 ${item.chip ? '' : 'text-ssf-green'}`} aria-hidden="true" />
                      {item.chip ? (
                        item.label
                      ) : (
                        <>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold text-ssf-ink">
                              {hasQuery ? highlight(item.label, query) : item.label}
                            </span>
                            {item.hint && <span className="block truncate text-xs text-ssf-muted">{item.hint}</span>}
                          </span>
                          {isActive ? (
                            <kbd className="hidden rounded-md border border-ssf-border bg-white px-1.5 py-0.5 font-sans text-[11px] text-ssf-muted sm:inline">
                              enter
                            </kbd>
                          ) : (
                            <ChevronRight className="h-4 w-4 shrink-0 text-ssf-muted" aria-hidden="true" />
                          )}
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
          {hasQuery && flat.length === 0 && (
            <p className="px-3 py-8 text-center text-sm text-ssf-muted">
              No matches for &ldquo;{query.trim()}&rdquo;.{slug ? '' : ' Open a unit to search its programs and circulars.'}
            </p>
          )}
          {!hasQuery && (
            <p className="mx-3 mt-2 hidden rounded-xl border border-dashed border-ssf-border px-3 py-2.5 text-xs text-ssf-muted sm:block">
              Tip: press <kbd className="rounded border border-ssf-border bg-white px-1.5 font-sans">/</kbd> anywhere to open search.
            </p>
          )}
        </div>
        <p role="status" className="sr-only">
          {hasQuery ? `${flat.length} result${flat.length === 1 ? '' : 's'}` : ''}
        </p>
      </div>
    </div>,
    document.body,
  );
}
