import { t } from '../lib/i18n';
import { Download, Ellipsis, Search, Settings, UserPlus, Users } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useGlassGlow } from '../hooks/useGlassGlow';
import { openCommandSearch } from '../lib/commandSearch';
import { promptInstall, useInstall } from '../lib/pwa';
import { prefersReducedMotion } from '../lib/motion';
import { BottomSheet } from './BottomSheet';

export interface TabItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end: boolean;
  /** Shows a small dot (and screen reader text) while the tab is not active. */
  hasNew?: boolean;
}

interface UnitDockProps {
  label: string;
  items: TabItem[];
  membersPath: string;
  adminPath: string | null;
  /** Show the Join button inside the pill. */
  showJoin?: boolean;
  joining?: boolean;
  onJoin?: () => void;
  /** Join result message, shown as a small pill above the dock. */
  status?: string | null;
  onDismissStatus?: () => void;
  /**
   * Action mode: [Home][Programs][action][More]. The More sheet then lists every other destination.
   * Join is never shown in this mode.
   */
  action?: ReactNode;
  /** Error line for the action (role=alert), shown above the dock in action mode. */
  actionStatus?: string | null;
}

const moreLink =
  'flex min-h-[44px] items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold text-ssf-ink hover:bg-ssf-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ssf-green';

/** Base width of the highlight element; scaleX stretches it to the active cell. */
const HIGHLIGHT_BASE = 96;

const cellBase =
  'relative flex h-12 w-full items-center justify-center gap-1 rounded-full text-[11px] font-semibold leading-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ssf-green';

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.matches(
    'input:not([type=checkbox], [type=radio], [type=range], [type=file], [type=button], [type=submit], [type=reset], [type=image], [type=color]), textarea, select, [contenteditable=""], [contenteditable="true"]',
  );
}

/**
 * Phone-only floating pill dock for unit pages. Same NavLinks as the top strip (aria-current included),
 * the remaining destinations in a More sheet, and Join for visitors. Publishes html[data-tabbar] so
 * BackToTop, the action bar and the page bottom padding stay clear of it.
 */
export function UnitDock({
  label,
  items,
  membersPath,
  adminPath,
  showJoin = false,
  joining = false,
  onJoin,
  status,
  onDismissStatus,
  action,
  actionStatus,
}: UnitDockProps) {
  const actionMode = Boolean(action);
  showJoin = showJoin && !actionMode;
  const [moreOpen, setMoreOpen] = useState(false);
  const { canInstall } = useInstall();
  const barRef = useRef<HTMLElement | null>(null);
  const listRef = useRef<HTMLUListElement | null>(null);
  const highlightRef = useRef<HTMLDivElement | null>(null);
  const { pathname } = useLocation();
  const membersActive = pathname === membersPath || pathname.startsWith(`${membersPath}/`);
  const adminActive = adminPath !== null && pathname.startsWith(adminPath);
  const moreActive = membersActive || adminActive;
  useGlassGlow(barRef);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.tabbar = '1';
    return () => {
      delete root.dataset.tabbar;
    };
  }, []);

  // Sliding highlight: transform only, measured from the active cell.
  const measure = useCallback(() => {
    const list = listRef.current;
    const highlight = highlightRef.current;
    if (!list || !highlight) return;
    const cell = list.querySelector('[aria-current="page"]')?.closest('li');
    if (!cell) {
      highlight.style.opacity = '0';
      return;
    }
    highlight.style.opacity = '1';
    highlight.style.transform = `translateX(${cell.offsetLeft}px) scaleX(${cell.offsetWidth / HIGHLIGHT_BASE})`;
  }, []);

  useLayoutEffect(() => {
    measure();
  }, [pathname, showJoin, items, measure]);

  useEffect(() => {
    const list = listRef.current;
    const highlight = highlightRef.current;
    if (!list || !highlight) return;
    // Enable the slide only after the first placement so the highlight does not fly in on load.
    const raf = requestAnimationFrame(() => {
      highlight.dataset.ready = '1';
    });
    if (typeof ResizeObserver === 'undefined') return () => cancelAnimationFrame(raf);
    const ro = new ResizeObserver(measure);
    ro.observe(list);
    list.querySelectorAll('li').forEach((li) => ro.observe(li));
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [measure, showJoin, items.length]);

  // Compact while scrolling down, expand on scroll up, after a pause, or on touch. Writes a data attribute only.
  useEffect(() => {
    const el = barRef.current;
    if (!el || prefersReducedMotion()) return;
    let lastY = window.scrollY;
    let down = 0;
    let raf = 0;
    let timer = 0;
    const expand = () => {
      down = 0;
      delete el.dataset.compact;
    };
    const frame = () => {
      raf = 0;
      const y = window.scrollY;
      const dy = y - lastY;
      lastY = y;
      if (dy > 0) down += dy;
      else if (dy < 0) expand();
      if (down > 8 && y > 80) el.dataset.compact = '1';
      window.clearTimeout(timer);
      timer = window.setTimeout(expand, 150);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    el.addEventListener('pointerdown', expand, { passive: true });
    el.addEventListener('touchstart', expand, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      el.removeEventListener('pointerdown', expand);
      el.removeEventListener('touchstart', expand);
      if (raf) cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      delete el.dataset.compact;
    };
  }, []);

  // Slide out of the way while a text field is focused (on-screen keyboard), and make it unreachable.
  useEffect(() => {
    const el = barRef.current;
    if (!el) return;
    const setTyping = (typing: boolean) => {
      if (typing) {
        el.dataset.typing = '1';
        el.setAttribute('aria-hidden', 'true');
      } else {
        delete el.dataset.typing;
        el.removeAttribute('aria-hidden');
      }
      el.inert = typing;
    };
    const onIn = (event: FocusEvent) => {
      if (isTypingTarget(event.target)) setTyping(true);
    };
    const onOut = (event: FocusEvent) => {
      if (!isTypingTarget(event.relatedTarget)) setTyping(false);
    };
    document.addEventListener('focusin', onIn);
    document.addEventListener('focusout', onOut);
    return () => {
      document.removeEventListener('focusin', onIn);
      document.removeEventListener('focusout', onOut);
      setTyping(false);
    };
  }, []);

  // Icon bounce and a short haptic tick on tap.
  const onTap = (event: ReactPointerEvent<HTMLUListElement>) => {
    const target = event.target as HTMLElement;
    const icon = target.closest('li')?.querySelector<HTMLElement>('[data-dock-icon]');
    if (!icon || prefersReducedMotion()) return;
    icon.classList.remove('ssf-dock-bounce');
    void icon.offsetWidth;
    icon.classList.add('ssf-dock-bounce');
    icon.addEventListener('animationend', () => icon.classList.remove('ssf-dock-bounce'), { once: true });
    if (typeof navigator.vibrate === 'function') navigator.vibrate(8);
  };

  const closeMore = () => setMoreOpen(false);
  const activeLabel = actionMode
    ? 'sr-only'
    : showJoin
      ? 'sr-only min-[390px]:not-sr-only'
      : 'sr-only min-[360px]:not-sr-only';
  const cellItem = actionMode ? 'w-11 shrink-0' : 'min-w-0 flex-1 has-[[aria-current=page]]:flex-none';
  const dockItems = actionMode ? items.slice(0, 2) : items;
  const sheetItems = actionMode ? items.slice(2) : showJoin ? items.slice(-1) : [];
  const shownStatus = actionMode ? actionStatus : status;

  return (
    <>
      {shownStatus && (
        <div
          role={actionMode ? 'alert' : 'status'}
          className="ssf-unit-surface no-print fixed inset-x-[12px] bottom-[calc(max(12px,env(safe-area-inset-bottom))+64px)] z-40 mx-auto flex max-w-md items-center gap-3 rounded-2xl border border-ssf-border px-4 py-2 shadow-[0_8px_24px_-8px_rgba(17,24,39,0.25)] max-[359px]:inset-x-[6px] sm:hidden"
        >
          <p className="min-w-0 flex-1 text-xs font-medium text-ssf-ink">{shownStatus}</p>
          {!actionMode && (
            <button
              type="button"
              onClick={onDismissStatus}
              className="inline-flex min-h-[44px] shrink-0 items-center rounded-full px-3 text-xs font-semibold text-ssf-green focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ssf-green"
            >
              OK
            </button>
          )}
        </div>
      )}

      <nav
        ref={barRef}
        data-dock
        aria-label={label}
        className="ssf-dock ssf-glass ssf-unit-surface no-print fixed inset-x-[12px] bottom-[max(12px,env(safe-area-inset-bottom))] z-40 mx-auto h-14 max-w-md rounded-full border border-ssf-border p-1 shadow-[0_10px_28px_-10px_rgba(17,24,39,0.3)] max-[359px]:inset-x-[6px] sm:hidden"
      >
        <div className="relative h-12">
          <div
            ref={highlightRef}
            aria-hidden="true"
            style={{ width: HIGHLIGHT_BASE, opacity: 0 }}
            className="pointer-events-none absolute inset-y-0 left-0 origin-left rounded-full bg-ssf-green-tint ring-1 ring-inset ring-ssf-green-border motion-reduce:transition-none data-[ready]:transition-transform data-[ready]:duration-[250ms] data-[ready]:ease-out"
          />
          <ul ref={listRef} onPointerDown={onTap} className="relative flex h-12 items-center">
            {dockItems.map((item, index) => {
              const Icon = item.icon;
              // Under 360px with Join shown, the last tab moves to More (unless active) to keep 44px targets.
              // Accepted: when Board itself is active at 320px, the five inactive cells are about 41.6px each.
              // Relies on Board staying last in UnitShell's tabItems.
              const squeeze =
                showJoin && index === dockItems.length - 1
                  ? ' max-[359px]:[&:not(:has([aria-current=page]))]:hidden'
                  : '';
              return (
                <li key={item.to} className={`${cellItem}${squeeze}`}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `${cellBase} ${isActive ? 'min-w-[44px] px-2 text-ssf-green' : 'text-ssf-muted'}`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span data-dock-icon className="relative inline-flex">
                          <Icon className="h-5 w-5" aria-hidden="true" />
                          {item.hasNew && !isActive && (
                            <span
                              aria-hidden="true"
                              className="absolute -right-1 -top-0.5 h-2 w-2 rounded-full bg-ssf-green ring-2 ring-white"
                            />
                          )}
                        </span>
                        <span className={isActive ? activeLabel : 'sr-only'}>{item.label}</span>
                        {item.hasNew && !isActive && <span className="sr-only">, new circulars</span>}
                      </>
                    )}
                  </NavLink>
                </li>
              );
            })}
            {actionMode && <li className="relative min-w-0 flex-1 px-1">{action}</li>}
            <li className={cellItem}>
              <button
                type="button"
                onClick={() => setMoreOpen(true)}
                aria-haspopup="dialog"
                aria-current={moreActive ? 'page' : undefined}
                className={`${cellBase} ${moreActive ? 'min-w-[44px] px-2 text-ssf-green' : 'text-ssf-muted'}`}
              >
                <span data-dock-icon className="inline-flex">
                  <Ellipsis className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className={moreActive ? activeLabel : 'sr-only'}>{t('More')}</span>
              </button>
            </li>
            {showJoin && (
              <li className="ml-1 shrink-0">
                <button
                  type="button"
                  onClick={onJoin}
                  disabled={joining}
                  aria-label="Join this unit"
                  className="inline-flex h-11 min-w-[44px] items-center justify-center gap-1.5 rounded-full bg-ssf-green px-3 text-xs font-semibold text-white transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ssf-green focus-visible:ring-offset-2 disabled:opacity-60 motion-reduce:transition-none"
                >
                  <span data-dock-icon className="inline-flex">
                    <UserPlus className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="hidden min-[430px]:inline">{joining ? 'Sending...' : 'Join'}</span>
                </button>
              </li>
            )}
          </ul>
        </div>
      </nav>

      <BottomSheet open={moreOpen} onClose={closeMore} title={t('More')}>
        <ul className="space-y-1">
          {sheetItems.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.to} className={actionMode ? undefined : 'min-[360px]:hidden'}>
                <Link to={item.to} onClick={closeMore} className={moreLink}>
                  <Icon className="h-5 w-5 text-ssf-green" aria-hidden="true" />
                  {item.label === 'Board' ? 'Leaderboard' : item.label}
                </Link>
              </li>
            );
          })}
          <li>
            <Link to={membersPath} onClick={closeMore} className={moreLink}>
              <Users className="h-5 w-5 text-ssf-green" aria-hidden="true" />
              {t('Members')}
            </Link>
          </li>
          {adminPath && (
            <li>
              <Link to={adminPath} onClick={closeMore} className={moreLink}>
                <Settings className="h-5 w-5 text-ssf-green" aria-hidden="true" />
                {t('Unit Admin')}
              </Link>
            </li>
          )}
          <li>
            <button
              type="button"
              onClick={() => {
                closeMore();
                openCommandSearch();
              }}
              className={`${moreLink} w-full text-left`}
            >
              <Search className="h-5 w-5 text-ssf-green" aria-hidden="true" />
              Search units, programs and circulars
            </button>
          </li>
          {canInstall && (
            <li>
              <button
                type="button"
                onClick={() => {
                  closeMore();
                  void promptInstall();
                }}
                className={`${moreLink} w-full text-left`}
              >
                <Download className="h-5 w-5 text-ssf-green" aria-hidden="true" />
                {t('Install app')}
              </button>
            </li>
          )}
        </ul>
      </BottomSheet>
    </>
  );
}
