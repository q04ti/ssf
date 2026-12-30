import { t } from '../../lib/i18n';
import FadeImage from '../../components/FadeImage';
import { IconTile } from '../../components/Assets';
import { Calendar, CalendarPlus, Check, CheckCircle2, Clock, MapPin, QrCode, ScanLine, Users } from 'lucide-react';
import { ShareButton } from '../../components/ShareButton';
import { PhotoWall } from '../../components/PhotoWall';

const QrScanner = lazy(() => import('../../components/QrScanner'));

/** A venue QR holds either the plain code or a link ending in ?code=XXXX. */
function codeFromScan(text: string): string {
  try {
    const fromUrl = new URL(text).searchParams.get('code');
    if (fromUrl) return fromUrl.trim().toUpperCase();
  } catch {
    // Not a link: treat the text itself as the code.
  }
  return text.trim().toUpperCase();
}
import { buildProgramIcs, downloadIcs } from '../../lib/calendarFile';
import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ProgramDetailSkeleton, UnitShellSkeleton } from '../../components/Skeletons';
import { ErrorNotice } from '../../components/StateViews';
import { UnitSection } from '../../components/UnitLayout';
import { useAuth } from '../../context/AuthContext';
import { invalidateProgramRsvp } from '../../hooks/useProgramRsvp';
import { clearSwr } from '../../hooks/useSwr';
import { useUnit } from '../../hooks/useUnit';
import { api } from '../../lib/api';
import { DayPill } from '../../components/DayPill';
import { Stamp } from '../../components/Stamp';
import { haptic } from '../../lib/motion';
import { useOnRefresh } from '../../lib/refresh';
import { formatDate, formatTime } from '../../lib/format';
import {
  getPriorityReservedSeats,
  getWhatsAppShareUrl,
} from '../../lib/levels';
import { ui } from '../../lib/ui';
import type { CheckInSubmission, Program, ProgramAttendeePublic } from '../../types';

export function UnitProgramDetailPage() {
  const { slug, id } = useParams();
  const { user, getMembershipForUnit } = useAuth();
  const navigate = useNavigate();
  const { unit, loading: unitLoading, error: unitError, reload: reloadUnit } = useUnit(slug);
  const [searchParams] = useSearchParams();

  const [program, setProgram] = useState<Program | null>(null);
  const [attendees, setAttendees] = useState<ProgramAttendeePublic[]>([]);
  const [submission, setSubmission] = useState<CheckInSubmission | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [rsvpLoading, setRsvpLoading] = useState(false);
  const [rsvpError, setRsvpError] = useState<string | null>(null);
  const [stamped, setStamped] = useState(false);
  const [rsvpNote, setRsvpNote] = useState('');
  const stampTimer = useRef(0);

  const [checkInCode, setCheckInCode] = useState(() => (searchParams.get('code') ?? '').trim());
  const [checkInMsg, setCheckInMsg] = useState<string | null>(null);
  const [checkInErr, setCheckInErr] = useState<string | null>(null);
  const [checkingIn, setCheckingIn] = useState(false);
  const [scanning, setScanning] = useState(false);
  const handleScan = useCallback((text: string) => {
    setCheckInCode(codeFromScan(text));
    setScanning(false);
  }, []);

  const loadData = useCallback(async () => {
    if (!id || !unit?.id) {
      if (!unitLoading) setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError(null);
    try {
      // Start every request together; the unit check below only decides what to show.
      const [prog, list, sub] = await Promise.all([
        api.getProgramById(id, unit.id),
        api.getProgramAttendeesPublic(id),
        user ? api.getMyCheckInSubmission(id) : Promise.resolve(null),
      ]);
      if (!prog || prog.unit_id !== unit.id) {
        setProgram(null);
        setAttendees([]);
        setSubmission(null);
        return;
      }
      setProgram(prog);
      setAttendees(list);
      setSubmission(sub);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Failed to load this program.');
    } finally {
      setLoading(false);
    }
  }, [id, unit?.id, unitLoading, user]);

  useEffect(() => {
    void loadData();
  }, [loadData]);
  // Pull to refresh re-runs the same loader. Skip it while an RSVP or check-in is in flight.
  useOnRefresh(() => {
    if (!rsvpLoading && !checkingIn) void loadData();
  });

  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      window.clearTimeout(stampTimer.current);
    };
  }, []);

  const handleRsvp = async () => {
    if (!program || !unit) return;
    if (!user) {
      navigate(`/auth/login?next=/u/${unit.slug}/programs/${program.id}`);
      return;
    }
    const wasGoing = program.user_rsvp_status === 'going';
    setRsvpLoading(true);
    setRsvpError(null);
    try {
      await api.toggleRsvp(program.id);
      clearSwr();
      invalidateProgramRsvp(program.id);
      await loadData();
      if (!mounted.current) return;
      haptic(10);
      window.clearTimeout(stampTimer.current);
      if (wasGoing) {
        setStamped(false);
        setRsvpNote('Your RSVP is cancelled.');
      } else {
        setStamped(true);
        setRsvpNote("You're marked as coming.");
        stampTimer.current = window.setTimeout(() => setStamped(false), 2300);
      }
    } catch (err) {
      setRsvpError(err instanceof Error ? err.message : 'RSVP failed');
    } finally {
      setRsvpLoading(false);
    }
  };

  const handleCheckInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!program || !unit) return;
    if (!user) {
      navigate(`/auth/login?next=/u/${unit.slug}/programs/${program.id}`);
      return;
    }
    setCheckingIn(true);
    setCheckInErr(null);
    setCheckInMsg(null);
    try {
      const res = await api.submitCheckInCode(program.id, checkInCode);
      clearSwr();
      setSubmission(res);
      setCheckInMsg('Check-in code accepted. Waiting for Unit Admin confirmation at the venue.');
      setCheckInCode('');
    } catch (err) {
      setCheckInErr(err instanceof Error ? err.message : 'Invalid or expired check-in code.');
    } finally {
      setCheckingIn(false);
    }
  };

  if (unitLoading) {
    return (
      <UnitShellSkeleton>
        <ProgramDetailSkeleton />
      </UnitShellSkeleton>
    );
  }
  if (unit && loading && program?.id !== id) {
    return (
      <UnitSection>
        <ProgramDetailSkeleton />
      </UnitSection>
    );
  }
  if (unitError || loadError) {
    const retry = () => {
      if (unitError) void reloadUnit();
      else void loadData();
    };
    if (!program || program.id !== id) {
      return (
        <div className="mx-auto max-w-xl px-4 py-12">
          <ErrorNotice message={(unitError || loadError) as string} onRetry={retry} />
          <Link to={unit ? `/u/${unit.slug}/programs` : '/'} className="mt-4 inline-flex min-h-[44px] items-center sm:min-h-0 text-sm font-semibold text-ssf-green">
            {unit ? 'Back to programs' : 'Back to all units'}
          </Link>
        </div>
      );
    }
  }
  if (!unit || !program || program.unit_id !== unit.id) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <ErrorNotice message="Program not found." />
        <Link to={unit ? `/u/${unit.slug}/programs` : '/'} className="mt-4 inline-flex min-h-[44px] items-center sm:min-h-0 text-sm font-semibold text-ssf-green">
          Back to programs
        </Link>
      </div>
    );
  }

  const membership = getMembershipForUnit(unit.id);
  const isApprovedMember = membership?.status === 'approved';
  const going = program.user_rsvp_status === 'going';
  const rsvpCount = program.rsvp_count ?? attendees.length;
  const seatsLeft = program.max_seats !== null ? Math.max(0, program.max_seats - rsvpCount) : null;
  const reserved = getPriorityReservedSeats(program.max_seats);

  const dockAction =
    !user || isApprovedMember ? (
      <span className="relative flex">
        <button
          type="button"
          onClick={handleRsvp}
          disabled={rsvpLoading}
          className={`${going ? ui.btnSecondary : ui.btnPrimary} !min-h-[44px] w-full min-w-0 !rounded-full !px-3`}
        >
          {going ? (
            <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span className="truncate">{rsvpLoading ? 'Updating...' : going ? 'Going' : "I'm Coming"}</span>
          {going && !rsvpLoading && <span className="sr-only"> (tap to cancel)</span>}
        </button>
        {stamped && going && <Stamp className="absolute -top-8 right-2" />}
      </span>
    ) : undefined;

  return (
    <UnitSection dockAction={dockAction} dockStatus={rsvpError}>
      <div className="mb-4">
        <Link to={`/u/${unit.slug}/programs`} className="inline-flex min-h-[44px] items-center sm:min-h-0 text-xs font-semibold text-ssf-green hover:underline">
          Back to all programs
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="min-w-0 space-y-8 lg:col-span-8">
          <article className={`${ui.panel} overflow-hidden !p-0`}>
            {program.image_url && (
              <FadeImage
                src={program.image_url}
                alt={program.title}
                frameClassName="aspect-[16/9] w-full border-b border-ssf-divider bg-ssf-subtle"
              />
            )}
            <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-3">
                <span className="rounded-full bg-ssf-blue-tint px-3 py-1 text-xs font-bold uppercase tracking-wider text-ssf-blue">
                  {program.category}
                </span>
                {seatsLeft !== null && (
                  <span className="rounded-full border border-ssf-blue-border bg-ssf-blue-tint px-3 py-0.5 text-xs font-semibold tabular-nums text-ssf-blue-dark">
                    {seatsLeft} of {program.max_seats} seats left
                    {reserved > 0 ? ` (${reserved} reserved for Gold members)` : ''}
                  </span>
                )}
              </div>

              <h2 className="mt-3 break-words text-[26px] font-bold text-ssf-ink sm:text-3xl">
                {program.title}
              </h2>

              <div className="mt-5 grid gap-3 rounded-2xl bg-ssf-blue-tint p-4 text-sm text-ssf-ink sm:grid-cols-3">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-ssf-green" aria-hidden="true" />
                  <span>{formatDate(program.date)}</span>
                  <DayPill date={program.date} />
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-ssf-green" aria-hidden="true" />
                  <span>
                    {formatTime(program.start_time)} to {formatTime(program.end_time)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-ssf-green" aria-hidden="true" />
                  <span className="break-words">{program.venue}</span>
                </div>
              </div>

              <p className="mt-5 whitespace-pre-line break-words text-[15px] leading-relaxed text-ssf-muted sm:text-base">
                {program.description}
              </p>

              {rsvpError && (
                <div role="alert" className="mt-4 rounded-xl border border-ssf-danger-border bg-ssf-card px-4 py-3 text-sm text-ssf-danger">
                  {rsvpError}
                </div>
              )}

              <div className="mt-6 flex flex-wrap gap-3">
                {(!user || isApprovedMember) && (
                  <span className="relative inline-flex max-sm:hidden">
                    <button
                      type="button"
                      onClick={handleRsvp}
                      disabled={rsvpLoading}
                      className={going ? ui.btnSecondary : ui.btnPrimary}
                    >
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      {rsvpLoading ? 'Updating...' : going ? "I'm Coming (Tap to cancel)" : "I'm Coming"}
                    </button>
                    {stamped && going && <Stamp className="absolute -right-3 -top-4" />}
                  </span>
                )}

                <button
                  type="button"
                  onClick={() => {
                    const ics = buildProgramIcs(program, unit.name, window.location.href);
                    if (ics) downloadIcs(ics, `.ics`);
                  }}
                  className={ui.btnSecondary}
                >
                  <CalendarPlus className="h-4 w-4 text-ssf-green" aria-hidden="true" />
                  {t('Add to calendar')}
                </button>
                <ShareButton
                  title={program.title}
                  text={`${program.title} | ${formatDate(program.date)} | ${program.venue} | ${unit.name}`}
                  url={window.location.href}
                  fallbackHref={getWhatsAppShareUrl(program, unit)}
                />
              </div>
              <p role="status" className="sr-only">{rsvpNote}</p>
              {!user && (
                <p className="mt-2.5 text-xs text-ssf-muted">
                  Only approved members of {unit.name} can RSVP. Log in as a unit member to RSVP and earn bonus points.
                </p>
              )}
              {user && !isApprovedMember && (
                <p className="mt-2.5 text-xs text-ssf-muted">
                  Only approved members of {unit.name} can RSVP or earn attendance points for this program.
                </p>
              )}
            </div>
          </article>
        </div>

        <aside className="min-w-0 space-y-6 lg:col-span-4">
          <section className={ui.panel}>
            <div className="flex items-center gap-2.5">
              <IconTile icon={QrCode} />
              <h3 className="text-lg font-bold text-ssf-ink">Venue Check-In</h3>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-ssf-muted">
              At the venue, enter the Check-In Code shown by your Unit Admin. Your admin confirms attendance before
              points are credited.
            </p>

            {!user ? (
              <div className="mt-4 rounded-xl bg-white p-3 text-xs text-ssf-muted">
                Log in as an approved member of {unit.name} to submit a venue check-in code.
              </div>
            ) : !isApprovedMember ? (
              <div className="mt-4 rounded-xl bg-white p-3 text-xs text-ssf-muted">
                Only approved members of {unit.name} can submit a venue check-in code.
              </div>
            ) : program.user_attended ? (
              <div className="mt-4 rounded-xl bg-white p-3 text-xs font-semibold text-ssf-green">
                Attendance confirmed and points awarded.
              </div>
            ) : submission?.status === 'pending' ? (
              <div className="mt-4 rounded-xl border border-ssf-blue-border bg-ssf-blue-tint p-3 text-xs font-medium text-ssf-blue-dark">
                Code <strong>{submission.code_entered}</strong> submitted. Waiting for Unit Admin confirmation.
              </div>
            ) : (
              <form onSubmit={handleCheckInSubmit} className="mt-4 space-y-3">
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <label htmlFor="venue-checkin-code" className={ui.label}>
                      {t('Venue Code')}
                    </label>
                    <button
                      type="button"
                      onClick={() => setScanning(true)}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-ssf-green hover:bg-ssf-green-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ssf-green"
                    >
                      <ScanLine className="h-4 w-4" aria-hidden="true" />
                      {t('Scan QR')}
                    </button>
                  </div>
                  <input
                    id="venue-checkin-code"
                    type="text"
                    value={checkInCode}
                    onChange={(e) => setCheckInCode(e.target.value.toUpperCase())}
                    placeholder="Enter check-in code"
                    aria-label="Check-in code"
                    required
                    className={`${ui.input} uppercase tracking-wider`}
                  />
                </div>
                <button type="submit" disabled={checkingIn} className={`${ui.btnPrimary} w-full text-xs`}>
                  {checkingIn ? 'Verifying...' : 'Submit Check-In Code'}
                </button>
              </form>
            )}

            {checkInMsg && <p role="status" className="mt-2.5 text-xs font-medium text-ssf-green">{checkInMsg}</p>}
            {checkInErr && <p role="alert" className="mt-2.5 text-xs font-medium text-ssf-danger">{checkInErr}</p>}
            {scanning && (
              <Suspense fallback={null}>
                <QrScanner onResult={handleScan} onClose={() => setScanning(false)} />
              </Suspense>
            )}
          </section>

          <PhotoWall
            programId={program.id}
            unitId={program.unit_id}
            userId={user?.id ?? null}
            canAdd={isApprovedMember}
            isUnitAdmin={isApprovedMember && membership?.role === 'admin'}
          />

          <section className={ui.panel}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <IconTile icon={Users} />
                <h3 className="text-lg font-bold text-ssf-ink">Who&apos;s Coming</h3>
              </div>
              <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold tabular-nums text-ssf-green">
                {rsvpCount}
              </span>
            </div>
            {attendees.length === 0 ? (
              <p className="mt-3 text-xs text-ssf-muted">Be the first member to tap &ldquo;I&apos;m Coming&rdquo;.</p>
            ) : (
              <div className="mt-3 flex flex-wrap gap-2">
                {attendees.map((a) => (
                  <span
                    key={a.user_id}
                    className="rounded-full bg-white px-3 py-1 text-xs font-medium text-ssf-ink"
                  >
                    {a.first_name}
                  </span>
                ))}
              </div>
            )}
          </section>
        </aside>
      </div>
    </UnitSection>
  );
}
