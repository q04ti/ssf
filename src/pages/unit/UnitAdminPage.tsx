import {
  Award,
  Calendar,
  Check,
  CheckSquare,
  FileText,
  Megaphone,
  Plus,
  QrCode,
  Settings,
  ShieldAlert,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { LevelBadge } from '../../components/LevelBadge';
import { UnitShell } from '../../components/UnitShell';
import { useAuth } from '../../context/AuthContext';
import { useUnit } from '../../hooks/useUnit';
import { api } from '../../lib/api';
import { formatDate, formatTime } from '../../lib/levels';
import {
  KERALA_DISTRICTS,
  THEME_COLOURS,
  type Attendance,
  type CheckInCode,
  type CheckInSubmission,
  type Circular,
  type PointLogEntry,
  type PointSourceType,
  type Program,
  type UnitMember,
  type UnitUpdate,
} from '../../types';

type AdminTab = 'overview' | 'programs' | 'circulars' | 'members' | 'points' | 'settings';

export function UnitAdminPage() {
  const { slug } = useParams();
  const { user, loading: authLoading, isUnitAdmin, refreshAuth } = useAuth();
  const { unit, loading: unitLoading, reload: reloadUnit } = useUnit(slug);

  const [tab, setTab] = useState<AdminTab>('overview');
  const [programs, setPrograms] = useState<Program[]>([]);
  const [circulars, setCirculars] = useState<Circular[]>([]);
  const [members, setMembers] = useState<UnitMember[]>([]);
  const [pointsLog, setPointsLog] = useState<PointLogEntry[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  // Selected program for attendance & check-in
  const [activeProgram, setActiveProgram] = useState<Program | null>(null);
  const [attendances, setAttendances] = useState<Attendance[]>([]);
  const [checkInCode, setCheckInCode] = useState<CheckInCode | null>(null);
  const [checkInSubs, setCheckInSubs] = useState<CheckInSubmission[]>([]);

  // Program form
  const [editingProgId, setEditingProgId] = useState<string | null>(null);
  const [pTitle, setPTitle] = useState('');
  const [pDesc, setPDesc] = useState('');
  const [pCat, setPCat] = useState('Study Circle');
  const [pDate, setPDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [pStart, setPStart] = useState('18:30');
  const [pEnd, setPEnd] = useState('20:00');
  const [pVenue, setPVenue] = useState('');
  const [pMaxSeats, setPMaxSeats] = useState('');
  const [pImageUrl, setPImageUrl] = useState<string | null>(null);

  // Circular form
  const [cTitle, setCTitle] = useState('');
  const [cBody, setCBody] = useState('');
  const [cCat, setCCat] = useState('Notice');
  const [cAttachUrl, setCAttachUrl] = useState<string | null>(null);

  // Feed update / shoutout form
  const [uTitle, setUTitle] = useState('');
  const [uBody, setUBody] = useState('');
  const [uType, setUType] = useState<UnitUpdate['update_type']>('update');

  // Points award form
  const [ptUserId, setPtUserId] = useState('');
  const [ptAmount, setPtAmount] = useState('20');
  const [ptSource, setPtSource] = useState<PointSourceType>('volunteer');
  const [ptReason, setPtReason] = useState('');
  const [ptProgramId, setPtProgramId] = useState('');

  // Unit settings form
  const [sName, setSName] = useState('');
  const [sDesc, setSDesc] = useState('');
  const [sDistrict, setSDistrict] = useState('Kannur');
  const [sDivision, setSDivision] = useState('');
  const [sColour, setSColour] = useState('#059669');
  const [sWhatsapp, setSWhatsapp] = useState('');
  const [sLogoUrl, setSLogoUrl] = useState<string | null>(null);

  const authorized = Boolean(unit && isUnitAdmin(unit.id));

  const loadAdminData = useCallback(async () => {
    if (!unit || !authorized) return;
    const [progs, circs, mems, logs] = await Promise.all([
      api.getProgramsForUnit(unit.id),
      api.getCircularsForUnit(unit.id),
      api.getUnitMembersAdmin(unit.id),
      api.getUnitPointsLogAdmin(unit.id),
    ]);
    setPrograms(progs);
    setCirculars(circs);
    setMembers(mems);
    setPointsLog(logs);
    const approved = mems.filter((m) => m.status === 'approved');
    if (approved[0] && !ptUserId) {
      setPtUserId(approved[0].user_id);
    }
  }, [unit, authorized, ptUserId]);

  useEffect(() => {
    if (unit) {
      setSName(unit.name);
      setSDesc(unit.description);
      setSDistrict(unit.district);
      setSDivision(unit.division);
      setSColour(unit.theme_colour);
      setSWhatsapp(unit.whatsapp_number || '');
      setSLogoUrl(unit.logo_url || null);
    }
  }, [unit]);

  useEffect(() => {
    void loadAdminData();
  }, [loadAdminData]);

  const loadAttendancePanel = useCallback(async (prog: Program) => {
    setActiveProgram(prog);
    const [atts, code, subs] = await Promise.all([
      api.getProgramAttendancesAdmin(prog.id),
      api.getActiveCheckInCodeAdmin(prog.id),
      api.getCheckInSubmissionsAdmin(prog.id),
    ]);
    setAttendances(atts);
    setCheckInCode(code);
    setCheckInSubs(subs);
  }, []);

  const approvedMembers = useMemo(() => members.filter((m) => m.status === 'approved'), [members]);
  const pendingMembers = useMemo(() => members.filter((m) => m.status === 'pending'), [members]);

  if (authLoading || unitLoading) {
    return <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-slate-500">Checking permissions...</div>;
  }

  // Visitor cannot see admin page -> redirect to login
  if (!user) {
    return <Navigate to={`/auth/login?next=${encodeURIComponent(`/u/${slug}/admin`)}`} replace />;
  }

  if (!unit) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12 text-center">
        <p className="font-bold text-slate-900">Unit not found.</p>
        <Link to="/" className="mt-3 inline-block text-sm text-emerald-700">
          Back to Home
        </Link>
      </div>
    );
  }

  // Tenant isolation: Unit Admin A CANNOT access Unit B's admin panel
  if (!authorized) {
    return (
      <UnitShell unit={unit}>
        <div className="mx-auto max-w-lg rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center">
          <ShieldAlert className="mx-auto h-10 w-10 text-rose-600" />
          <h2 className="mt-3 text-lg font-extrabold text-rose-900">Unit Admin Access Only</h2>
          <p className="mt-1.5 text-sm text-rose-700">
            You are not an authorised Unit Admin of <strong>{unit.name}</strong>. Unit Admins can only manage their
            own unit.
          </p>
          <Link
            to={`/u/${unit.slug}`}
            className="mt-4 inline-block rounded-xl bg-rose-700 px-4 py-2 text-xs font-semibold text-white"
          >
            Back to {unit.name}
          </Link>
        </div>
      </UnitShell>
    );
  }

  const showToast = (msg: string) => {
    setErrMsg(null);
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 4000);
  };

  const showError = (err: unknown) => {
    setFeedback(null);
    setErrMsg(err instanceof Error ? err.message : 'Action failed');
  };

  const handleSaveProgram = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        title: pTitle,
        description: pDesc,
        category: pCat,
        date: pDate,
        start_time: pStart,
        end_time: pEnd,
        venue: pVenue,
        max_seats: pMaxSeats ? parseInt(pMaxSeats, 10) : null,
        image_url: pImageUrl,
      };
      if (editingProgId) {
        await api.updateProgram(editingProgId, payload);
        showToast('Program updated.');
      } else {
        await api.createProgram(unit.id, payload);
        showToast('Program created!');
      }
      setEditingProgId(null);
      setPTitle('');
      setPDesc('');
      setPVenue('');
      setPMaxSeats('');
      setPImageUrl(null);
      await loadAdminData();
    } catch (err) {
      showError(err);
    }
  };

  const handleDeleteProgram = async (id: string) => {
    try {
      await api.deleteProgram(id);
      if (activeProgram?.id === id) setActiveProgram(null);
      await loadAdminData();
      showToast('Program deleted.');
    } catch (err) {
      showError(err);
    }
  };

  const handleMarkAttendance = async (userId: string) => {
    if (!activeProgram) return;
    try {
      await api.markAttendance(activeProgram.id, userId);
      await loadAttendancePanel(activeProgram);
      await loadAdminData();
      showToast('Attendance marked & points awarded (+10 pts, +5 if RSVP\'d).');
    } catch (err) {
      showError(err);
    }
  };

  const handleGenerateCode = async () => {
    if (!activeProgram) return;
    try {
      const code = await api.generateCheckInCode(activeProgram);
      setCheckInCode(code);
      showToast(`Live Check-In Code generated: ${code.code}`);
    } catch (err) {
      showError(err);
    }
  };

  const handleConfirmSubmission = async (subId: string) => {
    if (!activeProgram) return;
    try {
      await api.confirmCheckInSubmission(subId);
      await loadAttendancePanel(activeProgram);
      await loadAdminData();
      showToast('Check-in confirmed & points awarded!');
    } catch (err) {
      showError(err);
    }
  };

  const handleRejectSubmission = async (subId: string) => {
    if (!activeProgram) return;
    try {
      await api.rejectCheckInSubmission(subId);
      await loadAttendancePanel(activeProgram);
    } catch (err) {
      showError(err);
    }
  };

  const handleCreateCircular = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createCircular(unit.id, {
        title: cTitle,
        body: cBody,
        category: cCat,
        attachment_url: cAttachUrl,
      });
      setCTitle('');
      setCBody('');
      setCAttachUrl(null);
      await loadAdminData();
      showToast('Circular published!');
    } catch (err) {
      showError(err);
    }
  };

  const handleCreateUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createUnitUpdate(unit.id, { title: uTitle, body: uBody, update_type: uType });
      setUTitle('');
      setUBody('');
      showToast('Posted to unit feed!');
    } catch (err) {
      showError(err);
    }
  };

  const handleAwardPoints = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const pts = parseInt(ptAmount, 10);
      if (!ptUserId || isNaN(pts) || pts <= 0) throw new Error('Enter a valid member and positive points.');
      await api.awardPoints(unit.id, {
        user_id: ptUserId,
        points: pts,
        reason: ptReason,
        source_type: ptSource,
        program_id: ptProgramId || null,
      });
      setPtReason('');
      await loadAdminData();
      showToast(`Awarded +${pts} points!`);
    } catch (err) {
      showError(err);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.updateUnitSettings(unit.id, {
        name: sName,
        description: sDesc,
        district: sDistrict,
        division: sDivision,
        theme_colour: sColour,
        whatsapp_number: sWhatsapp,
        logo_url: sLogoUrl,
      });
      await reloadUnit();
      await refreshAuth();
      showToast('Unit settings saved!');
    } catch (err) {
      showError(err);
    }
  };

  const totalRsvps = programs.reduce((acc, p) => acc + (p.rsvp_count ?? 0), 0);
  const currentMonthPrefix = new Date().toISOString().slice(0, 7);
  const programsThisMonth = programs.filter((p) => p.date.startsWith(currentMonthPrefix)).length;

  const tabs: Array<{ id: AdminTab; label: string; icon: typeof Users }> = [
    { id: 'overview', label: 'Overview & Feed', icon: Megaphone },
    { id: 'programs', label: 'Programs & Check-In', icon: Calendar },
    { id: 'circulars', label: 'Circulars', icon: FileText },
    { id: 'members', label: `Members (${pendingMembers.length} pending)`, icon: Users },
    { id: 'points', label: 'Points & Log', icon: Award },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <UnitShell unit={unit}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">Unit Admin Dashboard</h2>
            <p className="text-xs text-slate-600">Scoped strictly to {unit.name}.</p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {tabs.map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                    tab === t.id
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        {feedback && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800">
            {feedback}
          </div>
        )}
        {errMsg && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-medium text-rose-700">
            {errMsg}
          </div>
        )}

        {/* OVERVIEW TAB */}
        {tab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: 'Approved Members', value: approvedMembers.length },
                { label: 'Programs This Month', value: programsThisMonth },
                { label: 'Total Points Awarded', value: unit.total_points },
                { label: 'Total Program RSVPs', value: totalRsvps },
              ].map((stat) => (
                <div key={stat.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                  <p className="text-xs font-medium text-slate-500">{stat.label}</p>
                  <p className="mt-1 text-2xl font-extrabold text-slate-900">{stat.value}</p>
                </div>
              ))}
            </div>

            <form onSubmit={handleCreateUpdate} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <h3 className="text-base font-extrabold text-slate-900">Post Unit Update / Shoutout</h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  value={uTitle}
                  onChange={(e) => setUTitle(e.target.value)}
                  placeholder="Headline (e.g. Shoutout: New Silver Member!)"
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                />
                <select
                  value={uType}
                  onChange={(e) => setUType(e.target.value as UnitUpdate['update_type'])}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                >
                  <option value="update">General Update</option>
                  <option value="shoutout">Member Shoutout</option>
                  <option value="result">Competition Result</option>
                  <option value="photo">Photo Post</option>
                </select>
              </div>
              <textarea
                rows={2}
                required
                value={uBody}
                onChange={(e) => setUBody(e.target.value)}
                placeholder="Write a short post for your unit timeline..."
                className="mt-3 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
              />
              <button
                type="submit"
                className="mt-3 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                Post to Unit Feed
              </button>
            </form>
          </div>
        )}

        {/* PROGRAMS & ATTENDANCE TAB */}
        {tab === 'programs' && (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-5">
              <form onSubmit={handleSaveProgram} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <h3 className="flex items-center gap-1.5 text-base font-extrabold text-slate-900">
                  <Plus className="h-4 w-4 text-emerald-600" />
                  {editingProgId ? 'Edit Program' : 'Create Program'}
                </h3>
                <div className="mt-3 space-y-3">
                  <input
                    type="text"
                    required
                    value={pTitle}
                    onChange={(e) => setPTitle(e.target.value)}
                    placeholder="Program Title *"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={pCat}
                      onChange={(e) => setPCat(e.target.value)}
                      placeholder="Category"
                      className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                    <input
                      type="number"
                      min={1}
                      value={pMaxSeats}
                      onChange={(e) => setPMaxSeats(e.target.value)}
                      placeholder="Max seats (optional)"
                      className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="date"
                      required
                      value={pDate}
                      onChange={(e) => setPDate(e.target.value)}
                      className="rounded-xl border border-slate-300 px-2 py-2 text-xs"
                    />
                    <input
                      type="time"
                      required
                      value={pStart}
                      onChange={(e) => setPStart(e.target.value)}
                      className="rounded-xl border border-slate-300 px-2 py-2 text-xs"
                    />
                    <input
                      type="time"
                      required
                      value={pEnd}
                      onChange={(e) => setPEnd(e.target.value)}
                      className="rounded-xl border border-slate-300 px-2 py-2 text-xs"
                    />
                  </div>
                  <input
                    type="text"
                    required
                    value={pVenue}
                    onChange={(e) => setPVenue(e.target.value)}
                    placeholder="Venue *"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  <textarea
                    rows={3}
                    value={pDesc}
                    onChange={(e) => setPDesc(e.target.value)}
                    placeholder="Short description..."
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700">
                    <Upload className="h-3.5 w-3.5" />
                    {pImageUrl ? 'Poster Attached ✓' : 'Upload Poster (optional)'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (f) setPImageUrl(await api.uploadAsset(f, 'programs'));
                      }}
                    />
                  </label>
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="flex-1 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      {editingProgId ? 'Save Changes' : 'Publish Program'}
                    </button>
                    {editingProgId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingProgId(null);
                          setPTitle('');
                          setPDesc('');
                          setPVenue('');
                        }}
                        className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              </form>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <h3 className="text-base font-extrabold text-slate-900">Unit Programs ({programs.length})</h3>
                <div className="mt-3 space-y-2.5">
                  {programs.map((p) => (
                    <div key={p.id} className="rounded-xl border border-slate-200 p-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-slate-900">{p.title}</p>
                          <p className="text-xs text-slate-500">
                            {formatDate(p.date)} · {formatTime(p.start_time)} · {p.rsvp_count ?? 0} RSVPs
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteProgram(p.id)}
                          aria-label={`Delete ${p.title}`}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => loadAttendancePanel(p)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                        >
                          <CheckSquare className="h-3.5 w-3.5" />
                          Attendance &amp; Check-In
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingProgId(p.id);
                            setPTitle(p.title);
                            setPDesc(p.description);
                            setPCat(p.category);
                            setPDate(p.date);
                            setPStart(p.start_time);
                            setPEnd(p.end_time);
                            setPVenue(p.venue);
                            setPMaxSeats(p.max_seats ? String(p.max_seats) : '');
                            setPImageUrl(p.image_url || null);
                          }}
                          className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700"
                        >
                          Edit
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Attendance & Check-In Panel */}
            <div className="lg:col-span-7">
              {!activeProgram ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
                  Select <strong>Attendance &amp; Check-In</strong> on any program to mark attendance or generate a
                  venue Check-In Code / QR.
                </div>
              ) : (
                <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                      Attendance &amp; Venue Check-In
                    </p>
                    <h3 className="text-lg font-extrabold text-slate-900">{activeProgram.title}</h3>
                  </div>

                  {/* Check-in Code & QR */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                          <QrCode className="h-4 w-4 text-emerald-600" />
                          Live Venue Check-In Code
                        </p>
                        <p className="text-xs text-slate-600">
                          Expires 2 hours after program ends ({formatTime(activeProgram.end_time)} + 2h).
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleGenerateCode}
                        className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                      >
                        {checkInCode ? 'Regenerate Code' : 'Generate Check-In Code'}
                      </button>
                    </div>

                    {checkInCode && (
                      <div className="mt-4 flex flex-wrap items-center gap-4 rounded-xl bg-white p-4">
                        <QRCodeSVG
                          value={`${window.location.origin}/u/${unit.slug}/programs/${activeProgram.id}?code=${checkInCode.code}`}
                          size={96}
                        />
                        <div>
                          <p className="text-xs text-slate-500">Share this code at the venue:</p>
                          <p className="mt-0.5 font-mono text-2xl font-extrabold tracking-widest text-emerald-700">
                            {checkInCode.code}
                          </p>
                          <p className="mt-1 text-[11px] text-slate-500">
                            Expires: {new Date(checkInCode.expires_at).toLocaleString('en-IN')}
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Incoming Check-in Submissions */}
                    {checkInSubs.length > 0 && (
                      <div className="mt-4 border-t border-slate-200 pt-3">
                        <p className="text-xs font-bold uppercase text-slate-600">Venue Check-In Requests</p>
                        <div className="mt-2 space-y-2">
                          {checkInSubs.map((sub) => (
                            <div
                              key={sub.id}
                              className="flex items-center justify-between rounded-lg bg-white px-3 py-2 text-xs"
                            >
                              <span>
                                <strong>{sub.user_name || sub.user_id}</strong> entered{' '}
                                <code>{sub.code_entered}</code> ({sub.status})
                              </span>
                              {sub.status === 'pending' && (
                                <div className="flex gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleConfirmSubmission(sub.id)}
                                    className="rounded-lg bg-emerald-600 px-2.5 py-1 font-semibold text-white"
                                  >
                                    Confirm
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleRejectSubmission(sub.id)}
                                    className="rounded-lg border border-slate-200 px-2.5 py-1 font-semibold text-slate-600"
                                  >
                                    Reject
                                  </button>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Checklist Attendance */}
                  <div>
                    <h4 className="text-sm font-extrabold text-slate-900">
                      Mark Attendance Checklist (+10 pts, +5 if RSVP&apos;d)
                    </h4>
                    <div className="mt-2.5 space-y-2">
                      {approvedMembers.map((m) => {
                        const marked = attendances.some((a) => a.user_id === m.user_id);
                        return (
                          <div
                            key={m.user_id}
                            className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5"
                          >
                            <div>
                              <p className="text-sm font-bold text-slate-900">{m.full_name}</p>
                              <p className="text-[11px] text-slate-500">
                                {m.level} · {m.total_points ?? 0} pts
                              </p>
                            </div>
                            {marked ? (
                              <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-100 px-3 py-1.5 text-xs font-bold text-emerald-800">
                                <Check className="h-3.5 w-3.5" />
                                Attended
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleMarkAttendance(m.user_id)}
                                className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                              >
                                Mark Attended
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* CIRCULARS TAB */}
        {tab === 'circulars' && (
          <div className="grid gap-6 lg:grid-cols-12">
            <form
              onSubmit={handleCreateCircular}
              className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5"
            >
              <h3 className="text-base font-extrabold text-slate-900">Publish Circular / Notice</h3>
              <input
                type="text"
                required
                value={cTitle}
                onChange={(e) => setCTitle(e.target.value)}
                placeholder="Circular Title *"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={cCat}
                onChange={(e) => setCCat(e.target.value)}
                placeholder="Category (e.g. Committee Notice, Volunteer Call)"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <textarea
                rows={4}
                required
                value={cBody}
                onChange={(e) => setCBody(e.target.value)}
                placeholder="Full notice text..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700">
                <Upload className="h-3.5 w-3.5" />
                {cAttachUrl ? 'Attachment Added ✓' : 'Attach PDF / Image (optional)'}
                <input
                  type="file"
                  accept="image/*,.pdf"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (f) setCAttachUrl(await api.uploadAsset(f, 'circulars'));
                  }}
                />
              </label>
              <button
                type="submit"
                className="w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
              >
                Publish Circular
              </button>
            </form>

            <div className="space-y-3 lg:col-span-7">
              {circulars.map((c) => (
                <div key={c.id} className="flex items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                  <div>
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                      {c.category}
                    </span>
                    <h4 className="mt-1 font-bold text-slate-900">{c.title}</h4>
                    <p className="mt-1 text-xs text-slate-600">{c.body}</p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await api.deleteCircular(c.id);
                      await loadAdminData();
                      showToast('Circular deleted.');
                    }}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* MEMBERS TAB */}
        {tab === 'members' && (
          <div className="space-y-6">
            {pendingMembers.length > 0 && (
              <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
                <h3 className="text-base font-extrabold text-amber-900">
                  Pending Join Requests ({pendingMembers.length})
                </h3>
                <div className="mt-3 space-y-2">
                  {pendingMembers.map((m) => (
                    <div
                      key={m.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white p-3"
                    >
                      <span className="text-sm font-bold text-slate-900">{m.full_name}</span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            await api.updateMemberStatusOrRole(unit.id, m.id, { status: 'approved' });
                            await loadAdminData();
                            showToast(`${m.full_name} approved!`);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await api.updateMemberStatusOrRole(unit.id, m.id, { status: 'rejected' });
                            await loadAdminData();
                            showToast('Request rejected.');
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700"
                        >
                          <X className="h-3.5 w-3.5" />
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <h3 className="text-base font-extrabold text-slate-900">
                Approved Members ({approvedMembers.length})
              </h3>
              <div className="mt-3 space-y-2">
                {approvedMembers.map((m) => (
                  <div
                    key={m.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="text-sm font-bold text-slate-900">{m.full_name}</span>
                      {m.level && <LevelBadge level={m.level} />}
                      <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-semibold uppercase text-slate-600">
                        {m.role}
                      </span>
                    </div>
                    {m.user_id !== user.id && (
                      <button
                        type="button"
                        onClick={async () => {
                          const nextRole = m.role === 'admin' ? 'member' : 'admin';
                          await api.updateMemberStatusOrRole(unit.id, m.id, { role: nextRole });
                          await loadAdminData();
                          showToast(`Updated ${m.full_name} role to ${nextRole}.`);
                        }}
                        className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        {m.role === 'admin' ? 'Remove Admin' : 'Make Unit Admin'}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* POINTS & LOG TAB */}
        {tab === 'points' && (
          <div className="grid gap-6 lg:grid-cols-12">
            <form
              onSubmit={handleAwardPoints}
              className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5"
            >
              <h3 className="text-base font-extrabold text-slate-900">Award Points (Admin Only)</h3>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setPtSource('volunteer');
                    setPtAmount('20');
                    setPtReason('Volunteered / helped organise program');
                  }}
                  className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700"
                >
                  +20 Volunteered
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPtSource('lead');
                    setPtAmount('30');
                    setPtReason('Led program / Performed');
                  }}
                  className="rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800"
                >
                  +30 Led / Won
                </button>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">Member *</label>
                <select
                  value={ptUserId}
                  onChange={(e) => setPtUserId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  {approvedMembers.map((m) => (
                    <option key={m.user_id} value={m.user_id}>
                      {m.full_name} ({m.total_points ?? 0} pts)
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-slate-600">Source Type *</label>
                  <select
                    value={ptSource}
                    onChange={(e) => setPtSource(e.target.value as PointSourceType)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-2.5 py-2 text-sm"
                  >
                    <option value="volunteer">Volunteer (+20)</option>
                    <option value="lead">Led Program (+30)</option>
                    <option value="win">Won / Performed (+30)</option>
                    <option value="manual">Manual Adjustment</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600">Points *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={500}
                    value={ptAmount}
                    onChange={(e) => setPtAmount(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">Related Program (optional)</label>
                <select
                  value={ptProgramId}
                  onChange={(e) => setPtProgramId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="">None / General unit contribution</option>
                  {programs.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">Reason *</label>
                <input
                  type="text"
                  required
                  value={ptReason}
                  onChange={(e) => setPtReason(e.target.value)}
                  placeholder="e.g. Volunteered at registration desk"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
              >
                Award Points
              </button>
            </form>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-7">
              <h3 className="text-base font-extrabold text-slate-900">Points Audit Log</h3>
              <p className="text-xs text-slate-500">Every point award records the member, reason, and awarding admin.</p>
              <div className="mt-3 max-h-[420px] space-y-2 overflow-y-auto">
                {pointsLog.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-bold text-slate-900">
                        {log.user_name || log.user_id} <span className="font-normal text-slate-500">· {log.source_type}</span>
                      </p>
                      <p className="text-slate-600">{log.reason}</p>
                      <p className="text-[11px] text-slate-400">
                        {formatDate(log.created_at)} · By {log.awarded_by_name || 'Admin'}
                      </p>
                    </div>
                    <span className="shrink-0 font-extrabold text-emerald-700">+{log.points}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* UNIT SETTINGS TAB */}
        {tab === 'settings' && (
          <form onSubmit={handleSaveSettings} className="max-w-2xl space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h3 className="text-base font-extrabold text-slate-900">Unit Settings</h3>
            <div>
              <label className="block text-xs font-medium text-slate-600">Unit Name</label>
              <input
                type="text"
                required
                value={sName}
                onChange={(e) => setSName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-600">District (Tag)</label>
                <select
                  value={sDistrict}
                  onChange={(e) => setSDistrict(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  {KERALA_DISTRICTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">Division / Sector</label>
                <input
                  type="text"
                  value={sDivision}
                  onChange={(e) => setSDivision(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">Description</label>
              <textarea
                rows={3}
                value={sDesc}
                onChange={(e) => setSDesc(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">Theme Colour</label>
              <div className="mt-2 flex gap-2">
                {THEME_COLOURS.map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => setSColour(c.value)}
                    className={`h-8 w-8 rounded-full border-2 ${
                      sColour === c.value ? 'border-slate-900 scale-110' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: c.value }}
                    title={c.name}
                  />
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">Contact WhatsApp</label>
              <input
                type="tel"
                value={sWhatsapp}
                onChange={(e) => setSWhatsapp(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700">
                <Upload className="h-3.5 w-3.5" />
                Change Logo
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (f) setSLogoUrl(await api.uploadAsset(f, 'logos'));
                  }}
                />
              </label>
            </div>
            <button
              type="submit"
              className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Save Settings
            </button>
          </form>
        )}
      </div>
    </UnitShell>
  );
}
