import { Calendar, CheckCircle2, Clock, MapPin, QrCode, Share2, Users } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ErrorNotice, PageSkeleton } from '../../components/StateViews';
import { ArchStack, Orb, SectionMarker, Sparkle } from '../../components/Motifs';
import { UnitShell } from '../../components/UnitShell';
import { useAuth } from '../../context/AuthContext';
import { useUnit } from '../../hooks/useUnit';
import { api } from '../../lib/api';
import {
  formatDate,
  formatTime,
  getPriorityReservedSeats,
  getWhatsAppShareUrl,
} from '../../lib/levels';
import { ui } from '../../lib/ui';
import type { CheckInSubmission, Program, ProgramAttendeePublic } from '../../types';

export function UnitProgramDetailPage() {
  const { slug, id } = useParams();
  const { user, getMembershipForUnit } = useAuth();
  const navigate = useNavigate();
  const { unit, loading: unitLoading } = useUnit(slug);

  const [program, setProgram] = useState<Program | null>(null);
  const [attendees, setAttendees] = useState<ProgramAttendeePublic[]>([]);
  const [submission, setSubmission] = useState<CheckInSubmission | null>(null);
  const [loading, setLoading] = useState(true);
  const [rsvpLoading, setRsvpLoading] = useState(false);
  const [rsvpError, setRsvpError] = useState<string | null>(null);

  const [checkInCode, setCheckInCode] = useState('');
  const [checkInMsg, setCheckInMsg] = useState<string | null>(null);
  const [checkInErr, setCheckInErr] = useState<string | null>(null);
  const [checkingIn, setCheckingIn] = useState(false);

  const loadData = useCallback(async () => {
    if (!id || !unit?.id) {
      if (!unitLoading) setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const prog = await api.getProgramById(id, unit.id);
      if (!prog || prog.unit_id !== unit.id) {
        setProgram(null);
        setAttendees([]);
        setSubmission(null);
        return;
      }
      const [list, sub] = await Promise.all([
        api.getProgramAttendeesPublic(id),
        user ? api.getMyCheckInSubmission(id) : Promise.resolve(null),
      ]);
      setProgram(prog);
      setAttendees(list);
      setSubmission(sub);
    } finally {
      setLoading(false);
    }
  }, [id, unit?.id, unitLoading, user]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleRsvp = async () => {
    if (!program || !unit) return;
    if (!user) {
      navigate(`/auth/login?next=/u/${unit.slug}/programs/${program.id}`);
      return;
    }
    setRsvpLoading(true);
    setRsvpError(null);
    try {
      await api.toggleRsvp(program.id);
      await loadData();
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
      setSubmission(res);
      setCheckInMsg('Check-in code accepted. Waiting for Unit Admin confirmation at the venue.');
      setCheckInCode('');
    } catch (err) {
      setCheckInErr(err instanceof Error ? err.message : 'Invalid or expired check-in code.');
    } finally {
      setCheckingIn(false);
    }
  };

  if (unitLoading || loading) {
    return <PageSkeleton rows={3} />;
  }
  if (!unit || !program || program.unit_id !== unit.id) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <ErrorNotice message="Program not found." />
        <Link to={unit ? `/u/${unit.slug}/programs` : '/'} className="mt-4 inline-block text-sm font-semibold text-ssf-green">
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

  return (
    <UnitShell unit={unit}>
      <div className="mb-4">
        <Link to={`/u/${unit.slug}/programs`} className="text-xs font-semibold text-ssf-green hover:underline">
          Back to all programs
        </Link>
      </div>

      <div className="grid gap-10 lg:grid-cols-12">
        <div className="space-y-8 lg:col-span-8">
          <article className={`${ui.panel} overflow-hidden !p-0`}>
            <div className="ssf-grain relative h-24 overflow-hidden bg-[#F7DC9B] sm:h-32" aria-hidden="true">
              <ArchStack className="absolute -bottom-1 right-6 h-24 w-48 sm:h-32 sm:w-64" />
              <Orb tone="peach" className="absolute -left-12 -top-16 h-48 w-48" />
              <Sparkle className="absolute left-[45%] top-5 h-5 w-5" color="#9C3A22" />
            </div>
            {program.image_url && (
              <div className="aspect-[16/9] w-full overflow-hidden border-b border-ssf-divider bg-ssf-subtle">
                <img src={program.image_url} alt={program.title} className="h-full w-full object-cover" />
              </div>
            )}
            <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-3">
                <span className="rounded-full bg-[#FBE3D0] px-3 py-1 text-xs font-bold uppercase tracking-wider text-ssf-orange">
                  {program.category}
                </span>
                {seatsLeft !== null && (
                  <span className="rounded-full border border-ssf-amber-border bg-ssf-amber-bg px-3 py-0.5 text-xs font-semibold tabular-nums text-ssf-amber-text">
                    {seatsLeft} of {program.max_seats} seats left
                    {reserved > 0 ? ` (${reserved} reserved for Gold members)` : ''}
                  </span>
                )}
              </div>

              <h2 className="font-display mt-3 break-words text-[26px] font-bold text-ssf-ink sm:text-3xl">
                {program.title}
              </h2>

              <div className="mt-5 grid gap-3 rounded-[20px] bg-[#FBE3D0] p-4 text-sm text-ssf-ink sm:grid-cols-3">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-ssf-green" aria-hidden="true" />
                  <span>{formatDate(program.date)}</span>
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
                <div role="alert" className="mt-4 rounded-[12px] border border-ssf-danger-border bg-ssf-card px-4 py-3 text-sm text-ssf-danger">
                  {rsvpError}
                </div>
              )}

              <div className="mt-6 flex flex-wrap gap-3">
                {(!user || isApprovedMember) && (
                  <button
                    type="button"
                    onClick={handleRsvp}
                    disabled={rsvpLoading}
                    className={going ? ui.btnSecondary : ui.btnPrimary}
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    {rsvpLoading ? 'Updating...' : going ? "I'm Coming (Tap to cancel)" : "I'm Coming"}
                  </button>
                )}

                <a
                  href={getWhatsAppShareUrl(program, unit)}
                  target="_blank"
                  rel="noreferrer"
                  className={ui.btnSecondary}
                >
                  <Share2 className="h-4 w-4 text-ssf-green" aria-hidden="true" />
                  WhatsApp Share
                </a>
              </div>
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

          {program.photos && program.photos.length > 0 && (
            <section>
              <h3 className="font-display flex items-center gap-2.5 text-lg font-bold text-ssf-ink"><SectionMarker variant={2} />Event Photos</h3>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                {program.photos.map((src, i) => (
                  <div key={i} className="aspect-[16/9] overflow-hidden rounded-[12px] border border-ssf-border bg-ssf-subtle">
                    <img
                      src={src}
                      alt={`${program.title} photo ${i + 1}`}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="space-y-6 lg:col-span-4">
          <section className={ui.panelSage}>
            <div className="flex items-center gap-2">
              <QrCode className="h-5 w-5 text-ssf-green" aria-hidden="true" />
              <h3 className="font-display text-lg font-bold text-ssf-ink">Venue Check-In</h3>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-ssf-muted">
              At the venue, enter the Check-In Code shown by your Unit Admin. Your admin confirms attendance before
              points are credited.
            </p>

            {!user ? (
              <div className="mt-4 rounded-[16px] bg-white/70 p-3 text-xs text-ssf-muted">
                Log in as an approved member of {unit.name} to submit a venue check-in code.
              </div>
            ) : !isApprovedMember ? (
              <div className="mt-4 rounded-[16px] bg-white/70 p-3 text-xs text-ssf-muted">
                Only approved members of {unit.name} can submit a venue check-in code.
              </div>
            ) : program.user_attended ? (
              <div className="mt-4 rounded-[16px] bg-white/70 p-3 text-xs font-semibold text-ssf-green">
                Attendance confirmed and points awarded.
              </div>
            ) : submission?.status === 'pending' ? (
              <div className="mt-4 rounded-[12px] border border-ssf-amber-border bg-ssf-amber-bg p-3 text-xs font-medium text-ssf-amber-text">
                Code <strong>{submission.code_entered}</strong> submitted. Waiting for Unit Admin confirmation.
              </div>
            ) : (
              <form onSubmit={handleCheckInSubmit} className="mt-4 space-y-3">
                <div>
                  <label htmlFor="venue-checkin-code" className={ui.label}>
                    Venue Code
                  </label>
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
          </section>

          <section className={ui.panelBlush}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-ssf-green" aria-hidden="true" />
                <h3 className="font-display text-lg font-bold text-ssf-ink">Who&apos;s Coming</h3>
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
                    className="rounded-full bg-white/80 px-3 py-1 text-xs font-medium text-ssf-ink"
                  >
                    {a.first_name}
                  </span>
                ))}
              </div>
            )}
          </section>
        </aside>
      </div>
    </UnitShell>
  );
}
