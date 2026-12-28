import { Ellipsis, Search, Settings, Users } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useGlassGlow } from '../hooks/useGlassGlow';
import { openCommandSearch } from '../lib/commandSearch';
import { BottomSheet } from './BottomSheet';

export interface TabItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end: boolean;
}

interface BottomTabBarProps {
  label: string;
  items: TabItem[];
  membersPath: string;
  adminPath: string | null;
}

const moreLink =
  'flex min-h-[44px] items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold text-ssf-ink hover:bg-ssf-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ssf-green';

/**
 * Phone-only bottom tab bar for unit pages. Same NavLinks as the top strip (aria-current included),
 * with the remaining destinations in a More sheet. Publishes its height as --tabbar-offset via
 * html[data-tabbar] so BackToTop and the page bottom padding stay clear of it.
 */
export function BottomTabBar({ label, items, membersPath, adminPath }: BottomTabBarProps) {
  const [moreOpen, setMoreOpen] = useState(false);
  const barRef = useRef<HTMLElement | null>(null);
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

  const closeMore = () => setMoreOpen(false);

  return (
    <>
      <nav
        ref={barRef}
        aria-label={label}
        className="ssf-glass no-print fixed inset-x-0 bottom-0 z-40 border-t border-ssf-border pb-[env(safe-area-inset-bottom)] sm:hidden"
      >
        <ul className="mx-auto grid max-w-lg grid-cols-6">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.to} className="min-w-0">
                <NavLink
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `relative flex h-14 min-h-[44px] flex-col items-center justify-center gap-0.5 px-0.5 text-[11px] font-semibold leading-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ssf-green ${
                      isActive ? 'text-ssf-green' : 'text-ssf-muted'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span
                        aria-hidden="true"
                        className={`absolute inset-x-3 top-0 h-0.5 rounded-full bg-ssf-green transition-opacity duration-200 motion-reduce:transition-none ${
                          isActive ? 'opacity-100' : 'opacity-0'
                        }`}
                      />
                      <Icon className="h-5 w-5" aria-hidden="true" />
                      <span className="max-w-full truncate">{item.label}</span>
                    </>
                  )}
                </NavLink>
              </li>
            );
          })}
          <li className="min-w-0">
            <button
              type="button"
              onClick={() => setMoreOpen(true)}
              aria-haspopup="dialog"
              aria-current={moreActive ? 'page' : undefined}
              className={`relative flex h-14 min-h-[44px] w-full flex-col items-center justify-center gap-0.5 px-0.5 text-[11px] font-semibold leading-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ssf-green ${
                moreActive ? 'text-ssf-green' : 'text-ssf-muted'
              }`}
            >
              <span
                aria-hidden="true"
                className={`absolute inset-x-3 top-0 h-0.5 rounded-full bg-ssf-green transition-opacity duration-200 motion-reduce:transition-none ${
                  moreActive ? 'opacity-100' : 'opacity-0'
                }`}
              />
              <Ellipsis className="h-5 w-5" aria-hidden="true" />
              <span>More</span>
            </button>
          </li>
        </ul>
      </nav>

      <BottomSheet open={moreOpen} onClose={closeMore} title="More">
        <ul className="space-y-1">
          <li>
            <Link to={membersPath} onClick={closeMore} className={moreLink}>
              <Users className="h-5 w-5 text-ssf-green" aria-hidden="true" />
              Members
            </Link>
          </li>
          {adminPath && (
            <li>
              <Link to={adminPath} onClick={closeMore} className={moreLink}>
                <Settings className="h-5 w-5 text-ssf-green" aria-hidden="true" />
                Unit Admin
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
        </ul>
      </BottomSheet>
    </>
  );
}
