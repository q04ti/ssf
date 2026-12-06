import { Calendar, CheckCircle2, Clock, MapPin, QrCode, Share2, Users } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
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
import type { CheckInSubmission, Program, ProgramAttendeePublic } from '../../types';

export function UnitProgramDetailPage() {
  const { slug, id } = useParams();
  const { user } = useAuth();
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
    if (!id) return;
    setLoading(true);
    try {
      const [prog, list, sub] = await Promise.all([
        api.getProgramById(id),
        api.getProgramAttendeesPublic(id),
        user ? api.getMyCheckInSubmission(id) : Promise.resolve(null),
      ]);
      setProgram(prog);
      setAttendees(list);
      setSubmission(sub);
    } finally {
      setLoading(false);
    }
  }, [id, user]);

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
      setCheckInMsg('Check-in code accepted! Awaiting Unit Admin confirmation at the venue.');
      setCheckInCode('');
    } catch (err) {
      setCheckInErr(err instanceof Error ? err.message : 'Invalid or expired check-in code.');
    } finally {
      setCheckingIn(false);
    }
  };

  if (unitLoading || loading) {
    return <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-[#465F4C]">Loading program...</div>;
  }
  if (!unit || !program) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12 text-center">
        <p className="font-bold text-[#1B3B24]">Program not found.</p>
        <Link to={unit ? `/u/${unit.slug}/programs` : '/'} className="mt-3 inline-block text-sm text-[#356E3E]">
          Back to programs
        </Link>
      </div>
    );
  }

  const going = program.user_rsvp_status === 'going';
  const rsvpCount = program.rsvp_count ?? attendees.length;
  const seatsLeft = program.max_seats !== null ? Math.max(0, program.max_seats - rsvpCount) : null;
  const reserved = getPriorityReservedSeats(program.max_seats);

  return (
    <UnitShell unit={unit}>
      <div className="mb-4">
        <Link to={`/u/${unit.slug}/programs`} className="text-xs font-semibold text-[#356E3E] hover:underline">
          ← All programs
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <article className="overflow-hidden rounded-[20px] border border-[#D6DFC8] bg-white">
            {program.image_url && (
              <img src={program.image_url} alt={program.title} className="h-56 w-full object-cover sm:h-72" />
            )}
            <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#DCE5CD] px-3 py-1 text-xs font-semibold text-[#245330]">
                  {program.category}
                </span>
                {seatsLeft !== null && (
                  <span className="rounded-full border border-[#DFC896] bg-[#F5ECD7] px-3 py-1 text-xs font-semibold text-[#7C5D1A]">
                    {seatsLeft} of {program.max_seats} seats left
                    {reserved > 0 ? ` (${reserved} reserved for Gold members)` : ''}
                  </span>
                )}
              </div>

              <h2 className="font-display mt-3.5 text-2xl font-bold text-[#245330] sm:text-3xl">
                {program.title}
              </h2>

              <div className="mt-5 grid gap-2.5 rounded-2xl border border-[#D6DFC8] bg-[#ECF1E2] p-4 text-sm text-[#1B3B24] sm:grid-cols-3">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-[#356E3E]" />
                  <span>{formatDate(program.date)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-[#356E3E]" />
                  <span>
                    {formatTime(program.start_time)} – {formatTime(program.end_time)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-[#356E3E]" />
                  <span>{program.venue}</span>
                </div>
              </div>

              <p className="mt-5 whitespace-pre-line text-sm leading-relaxed text-[#465F4C] sm:text-base">
                {program.description}
              </p>

              {rsvpError && (
                <div className="mt-4 rounded-xl border border-[#DFC896] bg-[#F5ECD7] px-3.5 py-2.5 text-sm text-[#9B3B2B]">
                  {rsvpError}
                </div>
              )}

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleRsvp}
                  disabled={rsvpLoading}
                  className={`inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold transition ${
                    going
                      ? 'bg-[#DCE5CD] text-[#245330] hover:bg-[#B6C89F]/70'
                      : 'bg-[#245330] text-white hover:bg-[#356E3E]'
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {rsvpLoading ? 'Updating...' : going ? "I'm Coming ✓ (Tap to cancel)" : "I'm Coming"}
                </button>

                <a
                  href={getWhatsAppShareUrl(program, unit)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-[#DCE5CD] px-5 py-3 text-sm font-semibold text-[#245330] transition hover:bg-[#B6C89F]/70"
                >
                  <Share2 className="h-4 w-4 text-[#356E3E]" />
                  WhatsApp Share
                </a>
              </div>
              {!user && (
                <p className="mt-2.5 text-xs text-[#465F4C]">
                  Log in to RSVP in one tap and earn +5 bonus points when you attend.
                </p>
              )}
            </div>
          </article>

          {/* Photos after event */}
          {program.photos && program.photos.length > 0 && (
            <section className="rounded-[20px] border border-[#D6DFC8] bg-white p-6">
              <h3 className="font-display text-lg font-bold text-[#245330]">Event Photos</h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {program.photos.map((src, i) => (
                  <img
                    key={i}
                    src={src}
                    alt={`${program.title} photo ${i + 1}`}
                    className="h-48 w-full rounded-2xl object-cover"
                    loading="lazy"
                  />
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Right column: Venue Check-in + Attendees (First names only) */}
        <aside className="space-y-6 lg:col-span-4">
          {/* Venue Check-In */}
          <section className="rounded-[20px] border border-[#D6DFC8] bg-white p-6">
            <div className="flex items-center gap-2">
              <QrCode className="h-5 w-5 text-[#356E3E]" />
              <h3 className="font-display text-lg font-bold text-[#245330]">Venue Check-In</h3>
            </div>
            <p className="mt-1.5 text-xs text-[#465F4C]">
              At the venue, enter the Check-In Code shown by your Unit Admin. Admin confirms attendance so points stay
              fair.
            </p>

            {program.user_attended ? (
              <div className="mt-3 rounded-xl border border-[#B6C89F] bg-[#DCE5CD]/70 p-3 text-xs font-semibold text-[#245330]">
                Attendance confirmed! Points awarded.
              </div>
            ) : submission?.status === 'pending' ? (
              <div className="mt-3 rounded-xl border border-[#DFC896] bg-[#F5ECD7] p-3 text-xs font-medium text-[#7C5D1A]">
                Code <strong>{submission.code_entered}</strong> submitted. Waiting for Unit Admin confirmation.
              </div>
            ) : (
              <form onSubmit={handleCheckInSubmit} className="mt-3.5 space-y-2.5">
                <input
                  type="text"
                  value={checkInCode}
                  onChange={(e) => setCheckInCode(e.target.value.toUpperCase())}
                  placeholder="Enter venue code (e.g. A7K92B)"
                  aria-label="Check-in code"
                  required
                  className="w-full rounded-xl border border-[#D6DFC8] bg-[#ECF1E2] px-3.5 py-2.5 text-sm uppercase tracking-wider text-[#1B3B24] outline-none focus:border-[#356E3E] focus:bg-white"
                />
                <button
                  type="submit"
                  disabled={checkingIn}
                  className="w-full rounded-full bg-[#245330] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#356E3E] disabled:opacity-60"
                >
                  {checkingIn ? 'Verifying...' : 'Submit Check-In Code'}
                </button>
              </form>
            )}

            {checkInMsg && <p className="mt-2 text-xs font-medium text-[#356E3E]">{checkInMsg}</p>}
            {checkInErr && <p className="mt-2 text-xs font-medium text-[#9B3B2B]">{checkInErr}</p>}
          </section>

          {/* Attendees list (First names only) */}
          <section className="rounded-[20px] border border-[#D6DFC8] bg-white p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-[#356E3E]" />
                <h3 className="font-display text-lg font-bold text-[#245330]">Who&apos;s Coming</h3>
              </div>
              <span className="rounded-full bg-[#DCE5CD] px-2.5 py-0.5 text-xs font-bold text-[#245330]">
                {rsvpCount}
              </span>
            </div>
            {attendees.length === 0 ? (
              <p className="mt-3 text-xs text-[#465F4C]">Be the first to tap &ldquo;I&apos;m Coming&rdquo;!</p>
            ) : (
              <div className="mt-3 flex flex-wrap gap-2">
                {attendees.map((a) => (
                  <span
                    key={a.user_id}
                    className="rounded-full border border-[#D6DFC8] bg-[#ECF1E2] px-3 py-1 text-xs font-medium text-[#1B3B24]"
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
