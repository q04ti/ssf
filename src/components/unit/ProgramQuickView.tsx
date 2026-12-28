import { Calendar, CheckCircle2, Clock, Eye, MapPin } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BottomSheet } from '../BottomSheet';
import { DayPill } from '../DayPill';
import { useAuth } from '../../context/AuthContext';
import { invalidateProgramRsvp, useProgramRsvp } from '../../hooks/useProgramRsvp';
import { clearSwr } from '../../hooks/useSwr';
import { api } from '../../lib/api';
import { formatDate, formatTime } from '../../lib/format';
import { getPriorityReservedSeats } from '../../lib/levels';
import { haptic } from '../../lib/motion';
import { ui } from '../../lib/ui';
import type { Program, Unit } from '../../types';

interface ProgramQuickViewProps {
  program: Program;
  unit: Pick<Unit, 'id' | 'slug' | 'name'>;
  /** Called after an RSVP toggle succeeds so the list can reload its data. */
  onChanged?: () => void;
  className?: string;
}

/**
 * A "Quick view" button plus the bottom sheet it opens. The button is a sibling of the card's
 * stretched link (relative z-10), so no interactive element is nested inside another.
 * The RSVP call and the sign-in and membership rules mirror UnitProgramDetailPage.
 */
export function ProgramQuickView({ program, unit, onChanged, className = '' }: ProgramQuickViewProps) {
  const { user, getMembershipForUnit } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState('');
  // Shows the new state at once, until the reloaded program reports a different status.
  const [override, setOverride] = useState<{ from: 'going' | null; going: boolean } | null>(null);
  const busyRef = useRef(false);

  // RSVP numbers are loaded per program (not with the list), and only once the sheet is open or the card already has them.
  const { info, loading: infoLoading, failed: rsvpFailed, retry: retryRsvp } = useProgramRsvp(program.id, { enabled: open, immediate: true });
  // Signed-out visitors only get redirected to login, so they never wait on the RSVP lookup.
  const rsvpLoading = infoLoading && !!user;
  const rsvpStatus = info?.user_rsvp_status ?? null;
  const going = override && override.from === rsvpStatus ? override.going : rsvpStatus === 'going';
  const isApprovedMember = getMembershipForUnit(unit.id)?.status === 'approved';
  const canRsvp = !user || isApprovedMember;
  const rsvps = info?.rsvp_count ?? 0;
  const seatsLeft = program.max_seats !== null && info ? Math.max(0, program.max_seats - rsvps) : null;
  const reserved = getPriorityReservedSeats(program.max_seats);
  const detailPath = `/u/${unit.slug}/programs/${program.id}`;

  const handleRsvp = async () => {
    if (busyRef.current) return;
    if (!user) {
      navigate(`/auth/login?next=${detailPath}`);
      return;
    }
    busyRef.current = true;
    setBusy(true);
    setError(null);
    const wasGoing = going;
    try {
      await api.toggleRsvp(program.id);
      clearSwr();
      invalidateProgramRsvp(program.id);
      haptic(10);
      setOverride({ from: rsvpStatus, going: !wasGoing });
      setNote(wasGoing ? 'Your RSVP is cancelled.' : "You're marked as coming.");
      onChanged?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'RSVP failed');
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setNote('');
          setError(null);
          setOpen(true);
        }}
        aria-haspopup="dialog"
        aria-label={`Quick view: ${program.title}`}
        className={`relative z-10 inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-ssf-border bg-white px-4 text-xs font-semibold text-ssf-ink transition-colors hover:bg-ssf-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ssf-green focus-visible:ring-offset-2 ${className}`}
      >
        <Eye className="h-3.5 w-3.5 text-ssf-green" aria-hidden="true" />
        Quick view
      </button>
      <BottomSheet open={open} onClose={() => setOpen(false)} title={program.title}>
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-ssf-blue-tint px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-ssf-blue">
              {program.category}
            </span>
            {seatsLeft !== null && (
              <span className="text-xs font-semibold tabular-nums text-ssf-blue-dark">
                {seatsLeft} seats left{reserved > 0 ? ` (${reserved} reserved for Gold members)` : ''}
              </span>
            )}
          </div>
          <div className="grid gap-2 text-sm text-ssf-ink">
            <span className="flex flex-wrap items-center gap-2">
              <Calendar className="h-4 w-4 shrink-0 text-ssf-green" aria-hidden="true" />
              {formatDate(program.date)}
              <DayPill date={program.date} />
            </span>
            <span className="flex items-center gap-2">
              <Clock className="h-4 w-4 shrink-0 text-ssf-green" aria-hidden="true" />
              {formatTime(program.start_time)} to {formatTime(program.end_time)}
            </span>
            <span className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-ssf-green" aria-hidden="true" />
              <span className="min-w-0 break-words">{program.venue}</span>
            </span>
          </div>
          {program.description?.trim() && (
            <p className="whitespace-pre-line break-words text-sm leading-relaxed text-ssf-muted">{program.description}</p>
          )}
          {error && (
            <div role="alert" className="rounded-xl border border-ssf-danger-border bg-ssf-card px-4 py-3 text-sm text-ssf-danger">
              {error}
            </div>
          )}
          <p role="status" className="sr-only">
            {note}
          </p>
          {canRsvp ? (
            <button
              type="button"
              onClick={() => (user && rsvpFailed ? retryRsvp() : void handleRsvp())}
              disabled={busy || rsvpLoading}
              className={`${going ? ui.btnSecondary : ui.btnPrimary} w-full`}
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              {busy ? 'Updating...' : user && rsvpFailed ? "Couldn't check your RSVP. Tap to retry" : rsvpLoading ? 'Checking your RSVP...' : going ? "I'm Coming (Tap to cancel)" : "I'm Coming"}
            </button>
          ) : (
            <p className="text-xs text-ssf-muted">Only approved members of {unit.name} can RSVP for this program.</p>
          )}
          <Link to={detailPath} className={`${ui.btnSecondary} w-full`} onClick={() => setOpen(false)}>
            Open full details
          </Link>
        </div>
      </BottomSheet>
    </>
  );
}
