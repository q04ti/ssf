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

  const [activeProgram, setActiveProgram] = useState<Program | null>(null);
  const [attendances, setAttendances] = useState<Attendance[]>([]);
  const [checkInCode, setCheckInCode] = useState<CheckInCode | null>(null);
  const [checkInSubs, setCheckInSubs] = useState<CheckInSubmission[]>([]);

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

  const [cTitle, setCTitle] = useState('');
  const [cBody, setCBody] = useState('');
  const [cCat, setCCat] = useState('Notice');
  const [cAttachUrl, setCAttachUrl] = useState<string | null>(null);

  const [uTitle, setUTitle] = useState('');
  const [uBody, setUBody] = useState('');
  const [uType, setUType] = useState<UnitUpdate['update_type']>('update');

  const [ptUserId, setPtUserId] = useState('');
  const [ptAmount, setPtAmount] = useState('20');
  const [ptSource, setPtSource] = useState<PointSourceType>('volunteer');
  const [ptReason, setPtReason] = useState('');
  const [ptProgramId, setPtProgramId] = useState('');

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
    return (
      <div className="mx-auto max-w-6xl px-4 py-12">
        <div className="h-10 w-64 rounded-lg bg-[#EEF2EC]" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to={`/auth/login?next=${encodeURIComponent(`/u/${slug}/admin`)}`} replace />;
  }

  if (!unit) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12 text-center">
        <p className="font-bold text-[#14261B]">Unit not found.</p>
        <Link to="/" className="mt-3 inline-block text-sm text-[#356E3E]">
          Back to Home
        </Link>
      </div>
    );
  }

  if (!authorized) {
    return (
      <UnitShell unit={unit}>
        <div className="mx-auto max-w-lg rounded-[16px] border border-[#E5C9C5] bg-white p-6 text-center shadow-[0_1px_2px_rgba(20,40,25,0.06),0_8px_24px_rgba(20,40,25,0.08)]">
          <ShieldAlert className="mx-auto h-10 w-10 text-[#9B3B2B]" />
          <h2 className="font-display mt-3 text-xl font-bold text-[#14261B]">Unit Admin Access Only</h2>
          <p className="mt-1.5 text-sm text-[#465F4C]">
            You are not an authorised Unit Admin of <strong className="text-[#14261B]">{unit.name}</strong>. Unit
            Admins can only manage their own unit.
          </p>
          <Link
            to={`/u/${unit.slug}`}
            className="mt-5 inline-flex min-h-[44px] items-center rounded-[12px] bg-[#245330] px-5 py-2 text-xs font-semibold text-white"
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
    setErrMsg(err instanceof Error ? err.message : 'Action failed. Please check the fields and try again.');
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
        showToast('Program created.');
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
      showToast("Attendance marked and points awarded (+10 pts, +5 if RSVP'd).");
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
      showToast('Check-in confirmed and points awarded.');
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
      showToast('Circular published.');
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
      showToast('Posted to unit feed.');
    } catch (err) {
      showError(err);
    }
  };

  const handleAwardPoints = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const pts = parseInt(ptAmount, 10);
      if (!ptUserId || isNaN(pts) || pts <= 0) throw new Error('Select a member and enter positive points.');
      await api.awardPoints(unit.id, {
        user_id: ptUserId,
        points: pts,
        reason: ptReason,
        source_type: ptSource,
        program_id: ptProgramId || null,
      });
      setPtReason('');
      await loadAdminData();
      showToast(`Awarded +${pts} points.`);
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
      showToast('Unit settings saved.');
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

  const inputClass =
    'min-h-[44px] w-full rounded-[12px] border border-[#D6DFC8] bg-white px-3.5 py-2 text-sm text-[#14261B] outline-none transition duration-150 focus:border-[#245330] focus:ring-2 focus:ring-[#245330]/20';
  const labelClass = 'mb-1.5 block text-[13px] font-semibold text-[#14261B]';

  return (
    <UnitShell unit={unit}>
      <div className="space-y-8">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-[28px] font-extrabold text-[#14261B]">Unit Admin Dashboard</h2>
              <p className="text-xs text-[#465F4C]">Committee controls scoped strictly to {unit.name}.</p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setTab('programs')}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] bg-[#245330] px-4 py-2 text-xs font-semibold text-white shadow-[0_4px_12px_rgba(36,83,48,0.25)] transition hover:bg-[#1C4125]"
              >
                <Plus className="h-4 w-4" />
                Create Program
              </button>
            </div>
          </div>

          {/* Clear Tab Bar */}
          <div className="-mx-4 flex gap-5 overflow-x-auto border-b border-[#E5EAE6] px-4">
            {tabs.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 border-b-2 px-1 py-2 text-xs font-semibold transition duration-150 sm:text-sm ${
                    active
                      ? 'border-[#245330] font-bold text-[#245330]'
                      : 'border-transparent text-[#465F4C] hover:text-[#14261B]'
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
          <div className="rounded-[12px] border border-[#D6DFC8] bg-white px-4 py-3 text-sm font-medium text-[#245330] shadow-[0_1px_2px_rgba(20,40,25,0.06)]">
            {feedback}
          </div>
        )}
        {errMsg && (
          <div className="rounded-[12px] border border-[#E5C9C5] bg-white px-4 py-3 text-sm font-medium text-[#9B3B2B] shadow-[0_1px_2px_rgba(20,40,25,0.06)]">
            {errMsg}
          </div>
        )}

        {/* OVERVIEW TAB */}
        {tab === 'overview' && (
          <div className="space-y-8">
            <div className="grid grid-cols-2 gap-4 border-b border-[#E5EAE6] pb-8 sm:grid-cols-4">
              {[
                { label: 'Approved Members', value: approvedMembers.length },
                { label: 'Programs This Month', value: programsThisMonth },
                { label: 'Total Points Awarded', value: unit.total_points },
                { label: 'Total Program RSVPs', value: totalRsvps },
              ].map((stat) => (
                <div key={stat.label} className="py-2">
                  <p className="font-display text-3xl font-extrabold tabular-nums text-[#245330]">{stat.value}</p>
                  <p className="mt-1 text-xs font-medium text-[#465F4C]">{stat.label}</p>
                </div>
              ))}
            </div>

            <form
              onSubmit={handleCreateUpdate}
              className="rounded-[16px] border border-[#D6DFC8] bg-white p-6 shadow-[0_1px_2px_rgba(20,40,25,0.06),0_8px_24px_rgba(20,40,25,0.08)]"
            >
              <h3 className="font-display text-lg font-bold text-[#14261B]">Post Unit Update or Shoutout</h3>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="upd-title" className={labelClass}>
                    Headline *
                  </label>
                  <input
                    id="upd-title"
                    type="text"
                    required
                    value={uTitle}
                    onChange={(e) => setUTitle(e.target.value)}
                    placeholder="e.g. Shoutout: New Silver Member"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="upd-type" className={labelClass}>
                    Post Type
                  </label>
                  <select
                    id="upd-type"
                    value={uType}
                    onChange={(e) => setUType(e.target.value as UnitUpdate['update_type'])}
                    className={inputClass}
                  >
                    <option value="update">General Update</option>
                    <option value="shoutout">Member Shoutout</option>
                    <option value="result">Competition Result</option>
                    <option value="photo">Photo Post</option>
                  </select>
                </div>
              </div>
              <div className="mt-4">
                <label htmlFor="upd-body" className={labelClass}>
                  Message *
                </label>
                <textarea
                  id="upd-body"
                  rows={2}
                  required
                  value={uBody}
                  onChange={(e) => setUBody(e.target.value)}
                  placeholder="Write a post for your unit timeline"
                  className="w-full rounded-[12px] border border-[#D6DFC8] bg-white px-3.5 py-2.5 text-sm text-[#14261B] outline-none focus:border-[#245330] focus:ring-2 focus:ring-[#245330]/20"
                />
              </div>
              <button
                type="submit"
                className="mt-4 min-h-[44px] rounded-[12px] bg-[#245330] px-5 py-2.5 text-xs font-semibold text-white shadow-[0_4px_12px_rgba(36,83,48,0.25)] transition hover:bg-[#1C4125]"
              >
                Post to Unit Feed
              </button>
            </form>
          </div>
        )}

        {/* PROGRAMS & ATTENDANCE TAB */}
        {tab === 'programs' && (
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="space-y-8 lg:col-span-5">
              <form
                onSubmit={handleSaveProgram}
                className="rounded-[16px] border border-[#D6DFC8] bg-white p-6 shadow-[0_1px_2px_rgba(20,40,25,0.06),0_8px_24px_rgba(20,40,25,0.08)]"
              >
                <h3 className="font-display flex items-center gap-1.5 text-lg font-bold text-[#14261B]">
                  <Plus className="h-4 w-4 text-[#245330]" />
                  {editingProgId ? 'Edit Program' : 'Create Program'}
                </h3>
                <div className="mt-4 space-y-4">
                  <div>
                    <label htmlFor="prog-title" className={labelClass}>
                      Program Title *
                    </label>
                    <input
                      id="prog-title"
                      type="text"
                      required
                      value={pTitle}
                      onChange={(e) => setPTitle(e.target.value)}
                      placeholder="Program Title *"
                      className={inputClass}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="prog-cat" className={labelClass}>
                        Category
                      </label>
                      <input
                        id="prog-cat"
                        type="text"
                        value={pCat}
                        onChange={(e) => setPCat(e.target.value)}
                        placeholder="Category"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="prog-seats" className={labelClass}>
                        Max Seats
                      </label>
                      <input
                        id="prog-seats"
                        type="number"
                        min={1}
                        value={pMaxSeats}
                        onChange={(e) => setPMaxSeats(e.target.value)}
                        placeholder="Optional"
                        className={inputClass}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label htmlFor="prog-date" className={labelClass}>
                        Date *
                      </label>
                      <input
                        id="prog-date"
                        type="date"
                        required
                        value={pDate}
                        onChange={(e) => setPDate(e.target.value)}
                        className="min-h-[44px] w-full rounded-[12px] border border-[#D6DFC8] bg-white px-2 py-2 text-xs text-[#14261B] outline-none focus:border-[#245330]"
                      />
                    </div>
                    <div>
                      <label htmlFor="prog-start" className={labelClass}>
                        Start *
                      </label>
                      <input
                        id="prog-start"
                        type="time"
                        required
                        value={pStart}
                        onChange={(e) => setPStart(e.target.value)}
                        className="min-h-[44px] w-full rounded-[12px] border border-[#D6DFC8] bg-white px-2 py-2 text-xs text-[#14261B] outline-none focus:border-[#245330]"
                      />
                    </div>
                    <div>
                      <label htmlFor="prog-end" className={labelClass}>
                        End *
                      </label>
                      <input
                        id="prog-end"
                        type="time"
                        required
                        value={pEnd}
                        onChange={(e) => setPEnd(e.target.value)}
                        className="min-h-[44px] w-full rounded-[12px] border border-[#D6DFC8] bg-white px-2 py-2 text-xs text-[#14261B] outline-none focus:border-[#245330]"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="prog-venue" className={labelClass}>
                      Venue *
                    </label>
                    <input
                      id="prog-venue"
                      type="text"
                      required
                      value={pVenue}
                      onChange={(e) => setPVenue(e.target.value)}
                      placeholder="Venue *"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="prog-desc" className={labelClass}>
                      Description
                    </label>
                    <textarea
                      id="prog-desc"
                      rows={3}
                      value={pDesc}
                      onChange={(e) => setPDesc(e.target.value)}
                      placeholder="Short description..."
                      className="w-full rounded-[12px] border border-[#D6DFC8] bg-white px-3.5 py-2.5 text-sm text-[#14261B] outline-none focus:border-[#245330] focus:ring-2 focus:ring-[#245330]/20"
                    />
                  </div>
                  <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-[12px] border border-[#D6DFC8] bg-white px-4 py-2 text-xs font-semibold text-[#14261B] hover:border-[#245330]">
                    <Upload className="h-3.5 w-3.5 text-[#245330]" />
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
                      className="min-h-[44px] flex-1 rounded-[12px] bg-[#245330] px-4 py-2.5 text-xs font-bold text-white shadow-[0_4px_12px_rgba(36,83,48,0.25)] transition hover:bg-[#1C4125]"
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
                        className="min-h-[44px] rounded-[12px] border border-[#D6DFC8] bg-white px-4 py-2 text-xs font-semibold text-[#14261B]"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              </form>

              <div>
                <h3 className="font-display text-lg font-bold text-[#14261B]">Unit Programs ({programs.length})</h3>
                <div className="mt-3 divide-y divide-[#E5EAE6] border-y border-[#E5EAE6]">
                  {programs.map((p) => (
                    <div key={p.id} className="py-4">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-[#14261B]">{p.title}</p>
                          <p className="mt-0.5 text-xs text-[#465F4C]">
                            {formatDate(p.date)}, {formatTime(p.start_time)}, {p.rsvp_count ?? 0} RSVPs
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteProgram(p.id)}
                          aria-label={`Delete ${p.title}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-transparent text-[#9B3B2B] transition hover:border-[#E5C9C5]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => loadAttendancePanel(p)}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] bg-[#245330] px-3.5 py-2 text-xs font-semibold text-white shadow-[0_4px_12px_rgba(36,83,48,0.2)] hover:bg-[#1C4125]"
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
                          className="min-h-[44px] rounded-[12px] border border-[#D6DFC8] bg-white px-3.5 py-2 text-xs font-semibold text-[#14261B] hover:border-[#245330]"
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
                <div className="rounded-[16px] border border-[#D6DFC8] bg-white p-10 text-center text-sm text-[#465F4C]">
                  Select <strong>Attendance &amp; Check-In</strong> on any program to mark attendance from the checklist
                  or generate a venue Check-In Code.
                </div>
              ) : (
                <div className="space-y-6 rounded-[16px] border border-[#D6DFC8] bg-white p-6 shadow-[0_1px_2px_rgba(20,40,25,0.06),0_8px_24px_rgba(20,40,25,0.08)]">
                  <div className="border-b border-[#E5EAE6] pb-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#356E3E]">
                      Attendance and Venue Check-In
                    </p>
                    <h3 className="font-display mt-1 text-xl font-extrabold text-[#14261B]">{activeProgram.title}</h3>
                  </div>

                  {/* Check-in Code & QR */}
                  <div className="border-b border-[#E5EAE6] pb-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="flex items-center gap-1.5 text-sm font-bold text-[#14261B]">
                          <QrCode className="h-4 w-4 text-[#245330]" />
                          Live Venue Check-In Code
                        </p>
                        <p className="text-xs text-[#465F4C]">
                          Expires 2 hours after program ends ({formatTime(activeProgram.end_time)} + 2h).
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleGenerateCode}
                        className="min-h-[44px] rounded-[12px] bg-[#245330] px-4 py-2 text-xs font-semibold text-white shadow-[0_4px_12px_rgba(36,83,48,0.25)] hover:bg-[#1C4125]"
                      >
                        {checkInCode ? 'Regenerate Code' : 'Generate Check-In Code'}
                      </button>
                    </div>

                    {checkInCode && (
                      <div className="mt-4 flex flex-wrap items-center gap-4 rounded-[14px] border border-[#D6DFC8] bg-white p-4">
                        <QRCodeSVG
                          value={`${window.location.origin}/u/${unit.slug}/programs/${activeProgram.id}?code=${checkInCode.code}`}
                          size={96}
                        />
                        <div>
                          <p className="text-xs text-[#465F4C]">Share this code at the venue:</p>
                          <p className="mt-0.5 font-mono text-2xl font-extrabold tracking-widest text-[#245330]">
                            {checkInCode.code}
                          </p>
                          <p className="mt-1 text-[11px] text-[#465F4C]">
                            Expires: {new Date(checkInCode.expires_at).toLocaleString('en-IN')}
                          </p>
                        </div>
                      </div>
                    )}

                    {checkInSubs.length > 0 && (
                      <div className="mt-4 border-t border-[#E5EAE6] pt-3">
                        <p className="text-xs font-bold uppercase text-[#465F4C]">Venue Check-In Requests</p>
                        <div className="mt-2 divide-y divide-[#E5EAE6]">
                          {checkInSubs.map((sub) => (
                            <div key={sub.id} className="flex items-center justify-between py-2.5 text-xs">
                              <span>
                                <strong className="text-[#14261B]">{sub.user_name || sub.user_id}</strong> entered{' '}
                                <code>{sub.code_entered}</code> ({sub.status})
                              </span>
                              {sub.status === 'pending' && (
                                <div className="flex gap-2">
                                  <button
                                    type="button"
                                    onClick={() => handleConfirmSubmission(sub.id)}
                                    className="min-h-[36px] rounded-[10px] bg-[#245330] px-3 py-1 font-semibold text-white"
                                  >
                                    Confirm
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleRejectSubmission(sub.id)}
                                    className="min-h-[36px] rounded-[10px] border border-[#D6DFC8] bg-white px-3 py-1 font-semibold text-[#14261B]"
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
                    <h4 className="text-sm font-bold text-[#14261B]">
                      Mark Attendance Checklist (+10 pts, +5 if RSVP&apos;d)
                    </h4>
                    <div className="mt-3 divide-y divide-[#E5EAE6]">
                      {approvedMembers.map((m) => {
                        const marked = attendances.some((a) => a.user_id === m.user_id);
                        return (
                          <div key={m.user_id} className="flex items-center justify-between py-3">
                            <div>
                              <p className="text-sm font-bold text-[#14261B]">{m.full_name}</p>
                              <p className="text-[11px] tabular-nums text-[#465F4C]">
                                {m.level}, {m.total_points ?? 0} pts
                              </p>
                            </div>
                            {marked ? (
                              <span className="inline-flex min-h-[40px] items-center gap-1 rounded-[10px] border border-[#B6C89F] bg-white px-3 py-1.5 text-xs font-bold text-[#245330]">
                                <Check className="h-3.5 w-3.5" />
                                Attended
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleMarkAttendance(m.user_id)}
                                className="min-h-[44px] rounded-[12px] bg-[#245330] px-4 py-1.5 text-xs font-semibold text-white shadow-[0_4px_12px_rgba(36,83,48,0.2)] hover:bg-[#1C4125]"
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
          <div className="grid gap-8 lg:grid-cols-12">
            <form
              onSubmit={handleCreateCircular}
              className="space-y-4 rounded-[16px] border border-[#D6DFC8] bg-white p-6 shadow-[0_1px_2px_rgba(20,40,25,0.06),0_8px_24px_rgba(20,40,25,0.08)] lg:col-span-5"
            >
              <h3 className="font-display text-lg font-bold text-[#14261B]">Publish Circular or Notice</h3>
              <div>
                <label htmlFor="circ-title" className={labelClass}>
                  Circular Title *
                </label>
                <input
                  id="circ-title"
                  type="text"
                  required
                  value={cTitle}
                  onChange={(e) => setCTitle(e.target.value)}
                  placeholder="Enter circular title"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="circ-cat" className={labelClass}>
                  Category
                </label>
                <input
                  id="circ-cat"
                  type="text"
                  value={cCat}
                  onChange={(e) => setCCat(e.target.value)}
                  placeholder="Committee Notice, Volunteer Call"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="circ-body" className={labelClass}>
                  Notice Text *
                </label>
                <textarea
                  id="circ-body"
                  rows={4}
                  required
                  value={cBody}
                  onChange={(e) => setCBody(e.target.value)}
                  placeholder="Full notice details"
                  className="w-full rounded-[12px] border border-[#D6DFC8] bg-white px-3.5 py-2.5 text-sm text-[#14261B] outline-none focus:border-[#245330] focus:ring-2 focus:ring-[#245330]/20"
                />
              </div>
              <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-[12px] border border-[#D6DFC8] bg-white px-4 py-2 text-xs font-semibold text-[#14261B]">
                <Upload className="h-3.5 w-3.5 text-[#245330]" />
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
                className="min-h-[44px] w-full rounded-[12px] bg-[#245330] px-4 py-2.5 text-xs font-bold text-white shadow-[0_4px_12px_rgba(36,83,48,0.25)] hover:bg-[#1C4125]"
              >
                Publish Circular
              </button>
            </form>

            <div className="divide-y divide-[#E5EAE6] border-y border-[#E5EAE6] lg:col-span-7">
              {circulars.map((c) => (
                <div key={c.id} className="flex items-start justify-between gap-3 py-5">
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#356E3E]">
                      {c.category}
                    </span>
                    <h4 className="mt-1 font-bold text-[#14261B]">{c.title}</h4>
                    <p className="mt-1 text-xs leading-relaxed text-[#465F4C]">{c.body}</p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Delete ${c.title}`}
                    onClick={async () => {
                      await api.deleteCircular(c.id);
                      await loadAdminData();
                      showToast('Circular deleted.');
                    }}
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] text-[#9B3B2B] hover:bg-[#FDF6F5]"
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
          <div className="space-y-8">
            {pendingMembers.length > 0 && (
              <section className="rounded-[16px] border border-[#D8C284] bg-white p-6 shadow-[0_1px_2px_rgba(20,40,25,0.06)]">
                <h3 className="font-display text-lg font-bold text-[#7A5C12]">
                  Pending Join Requests ({pendingMembers.length})
                </h3>
                <div className="mt-3 divide-y divide-[#E5EAE6]">
                  {pendingMembers.map((m) => (
                    <div key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-3.5">
                      <span className="text-sm font-bold text-[#14261B]">{m.full_name}</span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            await api.updateMemberStatusOrRole(unit.id, m.id, { status: 'approved' });
                            await loadAdminData();
                            showToast(`${m.full_name} approved.`);
                          }}
                          className="inline-flex min-h-[44px] items-center gap-1 rounded-[12px] bg-[#245330] px-4 py-2 text-xs font-semibold text-white"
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
                          className="inline-flex min-h-[44px] items-center gap-1 rounded-[12px] border border-[#D6DFC8] bg-white px-4 py-2 text-xs font-semibold text-[#14261B]"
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

            <section>
              <h3 className="font-display text-lg font-bold text-[#14261B]">
                Approved Members ({approvedMembers.length})
              </h3>
              <div className="mt-4 overflow-x-auto rounded-[16px] border border-[#D6DFC8] bg-white shadow-[0_1px_2px_rgba(20,40,25,0.06),0_8px_24px_rgba(20,40,25,0.08)]">
                <div className="divide-y divide-[#E5EAE6]">
                  {approvedMembers.map((m) => (
                    <div
                      key={m.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 transition hover:bg-[#F5F8F4]"
                    >
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="text-sm font-bold text-[#14261B]">{m.full_name}</span>
                        {m.level && <LevelBadge level={m.level} />}
                        <span className="text-xs font-semibold uppercase text-[#465F4C]">{m.role}</span>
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
                          className="min-h-[44px] rounded-[12px] border border-[#D6DFC8] bg-white px-4 py-2 text-xs font-semibold text-[#14261B] hover:border-[#245330]"
                        >
                          {m.role === 'admin' ? 'Remove Admin' : 'Make Unit Admin'}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>
        )}

        {/* POINTS & LOG TAB */}
        {tab === 'points' && (
          <div className="grid gap-8 lg:grid-cols-12">
            <form
              onSubmit={handleAwardPoints}
              className="space-y-4 rounded-[16px] border border-[#D6DFC8] bg-white p-6 shadow-[0_1px_2px_rgba(20,40,25,0.06),0_8px_24px_rgba(20,40,25,0.08)] lg:col-span-5"
            >
              <h3 className="font-display text-lg font-bold text-[#14261B]">Award Points (Admin Only)</h3>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPtSource('volunteer');
                    setPtAmount('20');
                    setPtReason('Volunteered / helped organise program');
                  }}
                  className="min-h-[38px] rounded-[10px] border border-[#D6DFC8] bg-white px-3 py-1 text-xs font-semibold text-[#245330] hover:border-[#245330]"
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
                  className="min-h-[38px] rounded-[10px] border border-[#D8C284] bg-white px-3 py-1 text-xs font-semibold text-[#7A5C12] hover:border-[#7A5C12]"
                >
                  +30 Led / Won
                </button>
              </div>
              <div>
                <label htmlFor="pt-member" className={labelClass}>
                  Member *
                </label>
                <select
                  id="pt-member"
                  value={ptUserId}
                  onChange={(e) => setPtUserId(e.target.value)}
                  className={inputClass}
                >
                  {approvedMembers.map((m) => (
                    <option key={m.user_id} value={m.user_id}>
                      {m.full_name} ({m.total_points ?? 0} pts)
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="pt-source" className={labelClass}>
                    Source Type *
                  </label>
                  <select
                    id="pt-source"
                    value={ptSource}
                    onChange={(e) => setPtSource(e.target.value as PointSourceType)}
                    className={inputClass}
                  >
                    <option value="volunteer">Volunteer (+20)</option>
                    <option value="lead">Led Program (+30)</option>
                    <option value="win">Won / Performed (+30)</option>
                    <option value="manual">Manual Adjustment</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="pt-amount" className={labelClass}>
                    Points *
                  </label>
                  <input
                    id="pt-amount"
                    type="number"
                    required
                    min={1}
                    max={500}
                    value={ptAmount}
                    onChange={(e) => setPtAmount(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>
              <div>
                <label htmlFor="pt-prog" className={labelClass}>
                  Related Program (optional)
                </label>
                <select
                  id="pt-prog"
                  value={ptProgramId}
                  onChange={(e) => setPtProgramId(e.target.value)}
                  className={inputClass}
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
                <label htmlFor="pt-reason" className={labelClass}>
                  Reason *
                </label>
                <input
                  id="pt-reason"
                  type="text"
                  required
                  value={ptReason}
                  onChange={(e) => setPtReason(e.target.value)}
                  placeholder="e.g. Volunteered at registration desk"
                  className={inputClass}
                />
              </div>
              <button
                type="submit"
                className="min-h-[44px] w-full rounded-[12px] bg-[#245330] px-4 py-2.5 text-xs font-bold text-white shadow-[0_4px_12px_rgba(36,83,48,0.25)] hover:bg-[#1C4125]"
              >
                Award Points
              </button>
            </form>

            <div className="lg:col-span-7">
              <h3 className="font-display text-lg font-bold text-[#14261B]">Points Audit Log</h3>
              <p className="text-xs text-[#465F4C]">Every point award records the member, reason, and awarding admin.</p>
              <div className="mt-4 max-h-[460px] overflow-y-auto rounded-[16px] border border-[#D6DFC8] bg-white shadow-[0_1px_2px_rgba(20,40,25,0.06),0_8px_24px_rgba(20,40,25,0.08)]">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 border-b border-[#E5EAE6] bg-white font-bold uppercase text-[#465F4C]">
                    <tr>
                      <th className="px-4 py-3">Member</th>
                      <th className="px-4 py-3">Reason</th>
                      <th className="px-4 py-3 text-right">Points</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5EAE6]">
                    {pointsLog.map((log) => (
                      <tr key={log.id} className="hover:bg-[#F5F8F4]">
                        <td className="px-4 py-3 align-top">
                          <p className="font-bold text-[#14261B]">{log.user_name || log.user_id}</p>
                          <p className="text-[11px] capitalize text-[#465F4C]">{log.source_type}</p>
                        </td>
                        <td className="px-4 py-3 align-top">
                          <p className="text-[#14261B]">{log.reason}</p>
                          <p className="text-[11px] text-[#465F4C]">
                            {formatDate(log.created_at)}, By {log.awarded_by_name || 'Admin'}
                          </p>
                        </td>
                        <td className="font-display px-4 py-3 text-right align-top text-sm font-bold tabular-nums text-[#245330]">
                          +{log.points}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* UNIT SETTINGS TAB */}
        {tab === 'settings' && (
          <form
            onSubmit={handleSaveSettings}
            className="max-w-2xl space-y-4 rounded-[16px] border border-[#D6DFC8] bg-white p-6 shadow-[0_1px_2px_rgba(20,40,25,0.06),0_8px_24px_rgba(20,40,25,0.08)]"
          >
            <h3 className="font-display text-lg font-bold text-[#14261B]">Unit Settings</h3>
            <div>
              <label htmlFor="set-name" className={labelClass}>
                Unit Name
              </label>
              <input
                id="set-name"
                type="text"
                required
                value={sName}
                onChange={(e) => setSName(e.target.value)}
                className={inputClass}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="set-district" className={labelClass}>
                  District (Tag)
                </label>
                <select
                  id="set-district"
                  value={sDistrict}
                  onChange={(e) => setSDistrict(e.target.value)}
                  className={inputClass}
                >
                  {KERALA_DISTRICTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="set-division" className={labelClass}>
                  Division / Sector
                </label>
                <input
                  id="set-division"
                  type="text"
                  value={sDivision}
                  onChange={(e) => setSDivision(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
            <div>
              <label htmlFor="set-desc" className={labelClass}>
                Description
              </label>
              <textarea
                id="set-desc"
                rows={3}
                value={sDesc}
                onChange={(e) => setSDesc(e.target.value)}
                className="w-full rounded-[12px] border border-[#D6DFC8] bg-white px-3.5 py-2.5 text-sm text-[#14261B] outline-none focus:border-[#245330] focus:ring-2 focus:ring-[#245330]/20"
              />
            </div>
            <div>
              <span className={labelClass}>Theme Colour</span>
              <div className="mt-1 flex gap-2">
                {THEME_COLOURS.map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => setSColour(c.value)}
                    className={`h-8 w-8 rounded-full border-2 ${
                      sColour === c.value ? 'scale-110 border-[#14261B]' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: c.value }}
                    title={c.name}
                  />
                ))}
              </div>
            </div>
            <div>
              <label htmlFor="set-wa" className={labelClass}>
                Contact WhatsApp
              </label>
              <input
                id="set-wa"
                type="tel"
                value={sWhatsapp}
                onChange={(e) => setSWhatsapp(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-[12px] border border-[#D6DFC8] bg-white px-4 py-2 text-xs font-semibold text-[#14261B] hover:border-[#245330]">
                <Upload className="h-3.5 w-3.5 text-[#245330]" />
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
              className="min-h-[44px] rounded-[12px] bg-[#245330] px-6 py-2.5 text-sm font-semibold text-white shadow-[0_4px_12px_rgba(36,83,48,0.25)] hover:bg-[#1C4125]"
            >
              Save Settings
            </button>
          </form>
        )}
      </div>
    </UnitShell>
  );
}
