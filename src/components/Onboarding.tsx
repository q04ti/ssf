import { t } from '../lib/i18n';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { Award, CalendarCheck, Check, FileText, Search, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { IconTile } from './Assets';
import { SiteLogo } from './SiteLogo';
import { useAuth } from '../context/AuthContext';
import { ui } from '../lib/ui';
import type { UnitSummary } from '../types';

const FOCUSABLE = 'button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';
const STEPS = 3;
const SUGGESTED = 5;
const MAX_RESULTS = 8;
const TITLES = ['Pick your unit', 'See what it does', "You're in"];

const FEATURES: Array<{ icon: LucideIcon; tone: 'green' | 'blue'; title: string; text: string }> = [
  { icon: CalendarCheck, tone: 'green', title: 'Programs and RSVP', text: 'See what your unit has planned and join programs in a tap.' },
  { icon: FileText, tone: 'blue', title: t('Circulars'), text: 'Read circulars and updates from your unit in one place.' },
  { icon: Award, tone: 'green', title: 'Points and rewards', text: 'Earn points for taking part and redeem them for rewards.' },
];

export default function Onboarding({
  units,
  onClose,
  onDismiss,
  onSkip,
}: {
  units: UnitSummary[];
  /** Called when the flow ends (also before navigating away). Should mark onboarding as seen. */
  onClose: () => void;
  /** Called for Esc, the X button and backdrop clicks. Hides the flow without marking it as seen. */
  onDismiss: () => void;
  /** Called for "Skip, just explore". Should mark as seen and send the visitor to the unit search. */
  onSkip: () => void;
}) {
  const navigate = useNavigate();
  const { user, hasUnit } = useAuth();
  const cardRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const titleId = useId();
  // Members with a unit go straight to the features step, since the final step ignores a picked unit.
  const skipPicker = Boolean(user && hasUnit);
  const [step, setStep] = useState(skipPicker ? 1 : 0);
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const queryRef = useRef(query);
  useEffect(() => {
    queryRef.current = query;
  }, [query]);

  const selected = units.find((u) => u.id === selectedId) ?? null;

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return units.slice(0, SUGGESTED);
    return units
      .filter(
        (u) =>
          u.name.toLowerCase().includes(q) ||
          u.district.toLowerCase().includes(q) ||
          u.division.toLowerCase().includes(q),
      )
      .slice(0, MAX_RESULTS);
  }, [units, query]);

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const html = document.documentElement;
    const previousOverflow = html.style.overflowY;
    html.style.overflowY = 'hidden';
    return () => {
      html.style.overflowY = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, []);

  // Move focus to the step heading on every step so screen readers announce it.
  useEffect(() => {
    headingRef.current?.focus();
  }, [step]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        // Esc in the search field clears the query first, like a normal search input.
        if (queryRef.current && document.activeElement instanceof HTMLInputElement) {
          setQuery('');
          return;
        }
        onDismiss();
        return;
      }
      if (event.key !== 'Tab' || !cardRef.current) return;
      const nodes = Array.from(cardRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (nodes.length === 0) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || !cardRef.current.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !cardRef.current.contains(active))) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onDismiss]);

  function go(path: string) {
    onClose();
    navigate(path);
  }

  const unitPath = selected ? `/u/${selected.slug}` : '/units';
  const unitName = selected?.name ?? 'your unit';

  return createPortal(
    <div
      className="ssf-welcome-backdrop fixed inset-0 z-50 flex items-stretch justify-center bg-ssf-ink/50 sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onDismiss();
      }}
    >
      <div
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="ssf-welcome-card relative flex h-full w-full flex-col overflow-y-auto bg-white p-5 sm:h-auto sm:max-h-[90dvh] sm:max-w-md sm:rounded-2xl sm:border sm:border-ssf-border sm:p-7 sm:shadow-[0_24px_48px_-12px_rgba(17,24,39,0.35)]"
      >
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Close welcome"
          className="absolute right-2 top-2 inline-flex h-11 w-11 items-center justify-center rounded-full text-ssf-muted transition hover:bg-ssf-subtle hover:text-ssf-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ssf-green"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
        <div className="border-l-4 border-ssf-green pl-3">
          <SiteLogo size="sm" className="!h-9" />
        </div>

        <div
          role="img"
          aria-label={`Step ${step + 1} of ${STEPS}`}
          className="mt-5 flex gap-1.5"
        >
          {TITLES.map((title, i) => (
            <span
              key={title}
              aria-hidden="true"
              className={`h-1.5 flex-1 rounded-full ${i <= step ? 'bg-ssf-green' : 'bg-ssf-border'}`}
            />
          ))}
        </div>
        <p className="sr-only" aria-live="polite">
          Step {step + 1} of {STEPS}: {TITLES[step]}
        </p>

        <div key={step} className="ssf-onboard-step mt-5 flex-1">
          <h2
            id={titleId}
            ref={headingRef}
            tabIndex={-1}
            className="pr-8 text-xl font-bold text-ssf-ink focus:outline-none"
          >
            {step === 0 && 'Pick your unit'}
            {step === 1 && `Here is what ${unitName} gets`}
            {step === 2 && "You're in"}
          </h2>

          {step === 0 && (
            <div className="mt-3">
              <p className="text-[15px] leading-relaxed text-ssf-muted">
                SSF units post their programs, circulars and updates here. Choose yours to get started.
              </p>
              <label className="relative mt-4 block">
                <span className="sr-only">Search units by name, district or division</span>
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ssf-muted"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  enterKeyHint="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search by name, district or division"
                  className="min-h-[44px] w-full rounded-full border border-ssf-border bg-white pl-10 pr-4 text-sm text-ssf-ink placeholder:text-ssf-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ssf-green"
                />
              </label>
              <ul className="mt-3 space-y-2">
                {visible.map((u) => {
                  const on = u.id === selectedId;
                  return (
                    <li key={u.id}>
                      <button
                        type="button"
                        aria-pressed={on}
                        onClick={() => setSelectedId(u.id)}
                        className={`flex min-h-[44px] w-full items-center justify-between gap-3 rounded-xl border px-4 py-2 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ssf-green ${
                          on
                            ? 'border-ssf-green bg-ssf-green-tint ring-2 ring-ssf-green'
                            : 'border-ssf-border bg-white hover:bg-ssf-subtle'
                        }`}
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold text-ssf-ink">{u.name}</span>
                          <span className="block truncate text-xs text-ssf-muted">
                            {[u.division, u.district].filter(Boolean).join(', ')}
                          </span>
                        </span>
                        {on && <Check className="h-5 w-5 shrink-0 text-ssf-green" aria-hidden="true" />}
                      </button>
                    </li>
                  );
                })}
              </ul>
              {visible.length === 0 && (
                <p className="mt-3 text-sm text-ssf-muted">No units match that search.</p>
              )}
              {visible.length === MAX_RESULTS && query.trim() && (
                <p className="mt-3 text-sm text-ssf-muted">Showing the first {MAX_RESULTS}. Keep typing to narrow the results.</p>
              )}
            </div>
          )}

          {step === 1 && (
            <ul className="mt-4 space-y-3">
              {FEATURES.map((f) => (
                <li key={f.title} className="flex items-start gap-3 rounded-xl border border-ssf-border p-3">
                  <IconTile icon={f.icon} tone={f.tone} />
                  <div>
                    <p className="text-sm font-semibold text-ssf-ink">{f.title}</p>
                    <p className="mt-0.5 text-sm leading-relaxed text-ssf-muted">{f.text}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {step === 2 && (
            <div className="mt-3">
              {user && hasUnit ? (
                <p className="text-[15px] leading-relaxed text-ssf-muted">
                  Your dashboard has your programs, circulars and points.
                </p>
              ) : user ? (
                <p className="text-[15px] leading-relaxed text-ssf-muted">
                  Open {unitName} to see its programs and circulars. You can join the unit from its page.
                </p>
              ) : (
                <p className="text-[15px] leading-relaxed text-ssf-muted">
                  Open {unitName} to see its programs and circulars. Sign up to join programs and earn points.
                </p>
              )}
              <div className="mt-5 flex flex-col gap-2">
                {user && hasUnit ? (
                  <button type="button" onClick={() => go('/dashboard')} className={ui.btnPrimary}>
                    Go to my dashboard
                  </button>
                ) : (
                  <>
                    <button type="button" onClick={() => go(unitPath)} className={ui.btnPrimary}>
                      {selected ? `Open ${selected.name}` : 'Browse units'}
                    </button>
                    {!user && (
                      <button type="button" onClick={() => go('/auth/signup')} className={ui.btnSecondary}>
                        {t('Sign up')}
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="mt-6 flex items-center justify-between gap-2">
          {step === 0 ? (
            <button
              type="button"
              onClick={onSkip}
              className="inline-flex min-h-[44px] items-center rounded-full px-3 text-sm font-semibold text-ssf-muted underline-offset-2 hover:text-ssf-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ssf-green"
            >
              Skip, just explore
            </button>
          ) : skipPicker && step === 1 ? (
            <span />
          ) : (
            <button type="button" onClick={() => setStep(step - 1)} className={ui.btnSecondary}>
              Back
            </button>
          )}
          {step < STEPS - 1 && (
            <button
              type="button"
              onClick={() => setStep(step + 1)}
              disabled={step === 0 && !selected}
              className={ui.btnPrimary}
            >
              Next
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
