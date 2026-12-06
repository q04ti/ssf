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
    return <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-slate-500">Loading program...</div>;
  }
  if (!unit || !program) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12 text-center">
        <p className="font-bold text-slate-900">Program not found.</p>
        <Link to={unit ? `/u/${unit.slug}/programs` : '/'} className="mt-3 inline-block text-sm text-emerald-700">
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
        <Link to={`/u/${unit.slug}/programs`} className="text-xs font-semibold text-emerald-700 hover:underline">
          ← All programs
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            {program.image_url && (
              <img src={program.image_url} alt={program.title} className="h-56 w-full object-cover sm:h-72" />
            )}
            <div className="p-6">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                  {program.category}
                </span>
                {seatsLeft !== null && (
                  <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
                    {seatsLeft} of {program.max_seats} seats left
                    {reserved > 0 ? ` (${reserved} reserved for Gold members)` : ''}
                  </span>
                )}
              </div>

              <h2 className="mt-3 text-2xl font-extrabold text-slate-900">{program.title}</h2>

              <div className="mt-4 grid gap-2 rounded-xl bg-slate-50 p-4 text-sm text-slate-700 sm:grid-cols-3">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-emerald-600" />
                  <span>{formatDate(program.date)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-emerald-600" />
                  <span>
                    {formatTime(program.start_time)} – {formatTime(program.end_time)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-emerald-600" />
                  <span>{program.venue}</span>
                </div>
              </div>

              <p className="mt-5 whitespace-pre-line text-sm leading-relaxed text-slate-700 sm:text-base">
                {program.description}
              </p>

              {rsvpError && (
                <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
                  {rsvpError}
                </div>
              )}

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleRsvp}
                  disabled={rsvpLoading}
                  className={`inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold shadow-sm transition ${
                    going
                      ? 'border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                      : 'bg-emerald-600 text-white hover:bg-emerald-700'
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {rsvpLoading ? 'Updating...' : going ? "I'm Coming ✓ (Tap to cancel)" : "I'm Coming"}
                </button>

                <a
                  href={getWhatsAppShareUrl(program, unit)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Share2 className="h-4 w-4 text-emerald-600" />
                  WhatsApp Share
                </a>
              </div>
              {!user && (
                <p className="mt-2 text-xs text-slate-500">
                  Log in to RSVP in one tap and earn +5 bonus points when you attend.
                </p>
              )}
            </div>
          </article>

          {/* Photos after event */}
          {program.photos && program.photos.length > 0 && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <h3 className="text-base font-extrabold text-slate-900">Event Photos</h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {program.photos.map((src, i) => (
                  <img
                    key={i}
                    src={src}
                    alt={`${program.title} photo ${i + 1}`}
                    className="h-48 w-full rounded-xl object-cover"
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
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center gap-2">
              <QrCode className="h-5 w-5 text-emerald-600" />
              <h3 className="text-base font-extrabold text-slate-900">Venue Check-In</h3>
            </div>
            <p className="mt-1.5 text-xs text-slate-600">
              At the venue, enter the Check-In Code shown by your Unit Admin. Admin confirms attendance so points stay
              fair.
            </p>

            {program.user_attended ? (
              <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
                Attendance confirmed! Points awarded.
              </div>
            ) : submission?.status === 'pending' ? (
              <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-800">
                Code <strong>{submission.code_entered}</strong> submitted. Waiting for Unit Admin confirmation.
              </div>
            ) : (
              <form onSubmit={handleCheckInSubmit} className="mt-3 space-y-2.5">
                <input
                  type="text"
                  value={checkInCode}
                  onChange={(e) => setCheckInCode(e.target.value.toUpperCase())}
                  placeholder="Enter venue code (e.g. A7K92B)"
                  aria-label="Check-in code"
                  required
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm uppercase tracking-wider outline-none focus:border-emerald-500"
                />
                <button
                  type="submit"
                  disabled={checkingIn}
                  className="w-full rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                >
                  {checkingIn ? 'Verifying...' : 'Submit Check-In Code'}
                </button>
              </form>
            )}

            {checkInMsg && <p className="mt-2 text-xs font-medium text-emerald-700">{checkInMsg}</p>}
            {checkInErr && <p className="mt-2 text-xs font-medium text-rose-600">{checkInErr}</p>}
          </section>

          {/* Attendees list (First names only) */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-emerald-600" />
                <h3 className="text-base font-extrabold text-slate-900">Who&apos;s Coming</h3>
              </div>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">
                {rsvpCount}
              </span>
            </div>
            {attendees.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500">Be the first to tap &ldquo;I&apos;m Coming&rdquo;!</p>
            ) : (
              <div className="mt-3 flex flex-wrap gap-2">
                {attendees.map((a) => (
                  <span
                    key={a.user_id}
                    className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700"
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
