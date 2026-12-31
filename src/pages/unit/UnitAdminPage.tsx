import { t } from '../../lib/i18n';
import FadeImage from '../../components/FadeImage';
import { Avatar } from '../../components/Avatar';
import { Award, Building2, Calendar, Check, CheckSquare, ClipboardList, FileText, Gift, Megaphone, Newspaper, Package, Pencil, Pin, PinOff, Plus, QrCode, Settings, ShieldAlert, Ticket, Trash2, UserPlus, Users, X } from 'lucide-react';
import { IconTile } from '../../components/Assets';
import { CollapsibleRow } from '../../components/CollapsibleRow';
import { FieldError } from '../../components/FieldError';
import { fieldErrorProps } from '../../lib/fieldError';
import { QRCodeSVG } from 'qrcode.react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { LevelBadge } from '../../components/LevelBadge';
import { AdminPanelSkeleton, SectionHeroSkeleton, UnitShellSkeleton } from '../../components/Skeletons';
import { EmptyState, ErrorNotice } from '../../components/StateViews';
import { EmptyInbox, NoCirculars, NoPoints, NoPrograms, NoRewards } from '../../components/Illustrations';
import { SectionHero } from '../../components/PageHeader';
import { UnitSection } from '../../components/UnitLayout';
import { useAuth } from '../../context/AuthContext';
import { useConfirm } from '../../components/ConfirmDialog';
import { DissolveUnitDialog } from '../../components/DissolveUnitDialog';
import { supabase } from '../../lib/supabase';
import { invalidateUnitCache, useUnit } from '../../hooks/useUnit';
import { api } from '../../lib/api';
import { ACCEPTED_TYPES, uploadUnitImage } from '../../lib/uploads';
import { formatDate, formatDateShort, formatDateTime, formatTime } from '../../lib/format';
import { ui } from '../../lib/ui';
import {
  KERALA_DISTRICTS,
  MAX_REWARD_POINTS,
  MAX_REWARD_STOCK,
  THEME_COLOURS,
  type Attendance,
  type CheckInCode,
  type CheckInSubmission,
  type Circular,
  type PointLogEntry,
  type PointSourceType,
  type Program,
  type RewardItem,
  type RewardRedemption,
  type UnitMember,
  type UnitUpdate,
} from '../../types';

type AdminTab = 'overview' | 'programs' | 'circulars' | 'members' | 'points' | 'rewards' | 'settings';

function FormPill({ id, label, open, onToggle }: { id: string; label: string; open: boolean; onToggle: () => void }) {
  return (
    <button type="button" onClick={onToggle} aria-expanded={open} aria-controls={id} className={`${ui.btnSecondary} text-xs`}>
      <Plus className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-45' : ''}`} aria-hidden="true" />
      {label}
    </button>
  );
}

export function UnitAdminPage() {
  const { slug } = useParams();
  const { user, loading: authLoading, isUnitAdmin, refreshAuth } = useAuth();
  const { unit, loading: unitLoading, reload: reloadUnit } = useUnit(slug);
  const confirm = useConfirm();
  const navigate = useNavigate();
  const [dissolveOpen, setDissolveOpen] = useState(false);
  const [dissolving, setDissolving] = useState(false);
  const [dissolveError, setDissolveError] = useState<string | null>(null);

  const [tab, setTab] = useState<AdminTab>('overview');
  const [programs, setPrograms] = useState<Program[]>([]);
  const [circulars, setCirculars] = useState<Circular[]>([]);
  const [unitUpdates, setUnitUpdates] = useState<UnitUpdate[]>([]);
  const [editingUpdateId, setEditingUpdateId] = useState<string | null>(null);
  const [openForms, setOpenForms] = useState({ update: false, program: false, circular: false, reward: false, settings: false, points: false });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const setFormOpen = (key: keyof typeof openForms, value: boolean) => {
    setFieldErrors({});
    setOpenForms((prev) => ({ ...prev, [key]: value }));
  };
  const clearFieldError = (id: string) =>
    setFieldErrors((prev) => {
      if (!(id in prev)) return prev;
      const { [id]: _removed, ...rest } = prev;
      void _removed;
      return rest;
    });
  const [members, setMembers] = useState<UnitMember[]>([]);
  const [pointsLog, setPointsLog] = useState<PointLogEntry[]>([]);
  const [rewardsError, setRewardsError] = useState<string | null>(null);
  const [rewardItems, setRewardItems] = useState<RewardItem[]>([]);
  const [redemptions, setRedemptions] = useState<RewardRedemption[]>([]);
  const [editingRewardId, setEditingRewardId] = useState<string | null>(null);
  const [rTitle, setRTitle] = useState('');
  const [rDesc, setRDesc] = useState('');
  const [rCost, setRCost] = useState('');
  const [rStock, setRStock] = useState('');
  const [rStockOriginal, setRStockOriginal] = useState<number | null>(null);
  const [rActive, setRActive] = useState(true);
  const [adminLoadedFor, setAdminLoadedFor] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const toastTimer = useRef(0);
  useEffect(() => () => window.clearTimeout(toastTimer.current), []);
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const [adminError, setAdminError] = useState<string | null>(null);

  const [activeProgram, setActiveProgram] = useState<Program | null>(null);
  const [attendances, setAttendances] = useState<Attendance[]>([]);
  const [checkInCode, setCheckInCode] = useState<CheckInCode | null>(null);
  const [checkInSubs, setCheckInSubs] = useState<CheckInSubmission[]>([]);

  const [editingProgId, setEditingProgId] = useState<string | null>(null);
  const [pTitle, setPTitle] = useState('');
  const [pDesc, setPDesc] = useState('');
  const [pCat, setPCat] = useState('Study Circle');
  const [pDate, setPDate] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  });
  const [pStart, setPStart] = useState('18:30');
  const [pEnd, setPEnd] = useState('20:00');
  const [pVenue, setPVenue] = useState('');
  const [pMaxSeats, setPMaxSeats] = useState('');

  const [cTitle, setCTitle] = useState('');
  const [cBody, setCBody] = useState('');
  const [cCat, setCCat] = useState('Notice');

  const [uImage, setUImage] = useState<File | null>(null);
  const [rImage, setRImage] = useState<File | null>(null);
  const [uExistingImage, setUExistingImage] = useState<string | null>(null);
  const [rExistingImage, setRExistingImage] = useState<string | null>(null);
  const [uRemoveImage, setURemoveImage] = useState(false);
  const [rRemoveImage, setRRemoveImage] = useState(false);
  const [imageInputKey, setImageInputKey] = useState(0);
  const [uploading, setUploading] = useState(false);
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

  const authorized = Boolean(unit && isUnitAdmin(unit.id));

  const startDissolve = async () => {
    if (!unit) return;
    const ok = await confirm({
      title: 'Dissolve this unit?',
      message: 'Are you sure? The unit, its programs, circulars, updates, rewards, points, memberships and images will be permanently deleted. This cannot be undone.',
      confirmLabel: 'Continue',
      cancelLabel: t('Cancel'),
      variant: 'danger',
    });
    if (!ok) return;
    setDissolveError(null);
    setDissolveOpen(true);
  };

  const finishDissolve = async () => {
    if (!unit || dissolving) return;
    setDissolving(true);
    setDissolveError(null);
    try {
      const { data } = (await supabase?.auth.getSession()) ?? { data: { session: null } };
      const token = data.session?.access_token;
      if (!token) throw new Error('Sign in again to dissolve this unit.');
      const res = await fetch('/api/dissolve-unit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ unit_id: unit.id, confirm_name: unit.name }),
      }).catch(() => null);
      if (!res) throw new Error('Could not reach the server. Check your connection and try again.');
      if (!res.ok) {
        const info = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(info?.error || 'Could not dissolve the unit.');
      }
      invalidateUnitCache();
      await refreshAuth();
      setDissolveOpen(false);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setDissolveError(err instanceof Error ? err.message : 'Could not dissolve the unit.');
    } finally {
      setDissolving(false);
    }
  };

  // `afterWrite` is false for the first load and retries, which only read, so the cached unit stays usable.
  const loadAdminData = useCallback(async (afterWrite = true) => {
    if (!unit || !authorized) return;
    // Every admin write reloads through here, so cached lists elsewhere are stale from this point.
    // invalidateUnitCache also clears the shared public-units result, saved unit payloads and RSVP counts.
    if (afterWrite) invalidateUnitCache(unit.slug);
    const [progs, circs, upds, mems, logs, rItems, rReds] = await Promise.all([
      api.getProgramsForUnit(unit.id),
      api.getCircularsForUnit(unit.id),
      api.getUpdatesForUnit(unit.id),
      api.getUnitMembersAdmin(unit.id),
      api.getUnitPointsLogAdmin(unit.id),
      api.getRewardItems(unit.id).catch((err: unknown) => err as Error),
      api.getRedemptions(unit.id).catch((err: unknown) => err as Error),
    ]);
    setPrograms(progs);
    setCirculars(circs);
    setUnitUpdates(upds);
    setMembers(mems);
    setPointsLog(logs);
    // Rewards load separately so the rest of the admin panel works before migration 006 is applied.
    if (rItems instanceof Error || rReds instanceof Error) {
      const failure = rItems instanceof Error ? rItems : (rReds as Error);
      setRewardsError(failure.message);
    } else {
      setRewardsError(null);
      setRewardItems(rItems);
      setRedemptions(rReds);
    }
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
    }
  }, [unit]);

  useEffect(() => {
    const id = unit?.id;
    let cancelled = false;
    loadAdminData(false).then(() => {
      if (cancelled) return;
      setAdminError(null);
      if (id) setAdminLoadedFor(id);
    }).catch((err) => {
      if (!cancelled) setAdminError(err instanceof Error ? err.message : 'Failed to load admin data');
    });
    return () => {
      cancelled = true;
    };
  }, [loadAdminData, unit?.id]);

  const loadAttendancePanel = useCallback(async (prog: Program) => {
    try {
      const [atts, code, subs] = await Promise.all([
        api.getProgramAttendancesAdmin(prog.id),
        api.getActiveCheckInCodeAdmin(prog.id),
        api.getCheckInSubmissionsAdmin(prog.id),
      ]);
      setAttendances(atts);
      setCheckInCode(code);
      setCheckInSubs(subs);
      setActiveProgram(prog);
    } catch (err) {
      setFeedback(null);
      setErrMsg(err instanceof Error ? err.message : 'Failed to load attendance details.');
    }
  }, []);

  const approvedMembers = useMemo(() => members.filter((m) => m.status === 'approved'), [members]);
  const pendingMembers = useMemo(() => members.filter((m) => m.status === 'pending'), [members]);
  const memberNameById = useMemo(() => {
    const map: Record<string, string> = {};
    for (const m of members) {
      if (m.full_name) map[m.user_id] = m.full_name;
    }
    return map;
  }, [members]);

  if (authLoading || unitLoading) {
    return (
      <UnitShellSkeleton>
        <SectionHeroSkeleton />
        <AdminPanelSkeleton />
      </UnitShellSkeleton>
    );
  }

  if (!user) {
    return <Navigate to={`/auth/login?next=${encodeURIComponent(`/u/${slug}/admin`)}`} replace />;
  }

  if (!unit) {
    return (
      <main className="mx-auto max-w-xl px-4 py-12 text-center">
        <p className="font-bold text-ssf-ink">Unit not found.</p>
        <Link to="/" className="mt-3 inline-flex min-h-[44px] items-center sm:min-h-0 text-sm text-ssf-green">
          Back to Home
        </Link>
      </main>
    );
  }

  if (!authorized) {
    return (
      <UnitSection>
        <div className="mx-auto max-w-lg rounded-xl border border-ssf-danger-border bg-ssf-card p-6 text-center">
          <ShieldAlert className="mx-auto h-10 w-10 text-ssf-danger" aria-hidden="true" />
          <h2 className="mt-3 text-xl font-bold text-ssf-ink">Unit Admin Access Only</h2>
          <p className="mt-1.5 text-sm text-ssf-muted">
            You are not an authorised Unit Admin of <strong className="text-ssf-ink">{unit.name}</strong>. Unit
            Admins can only manage their own unit.
          </p>
          <Link to={`/u/${unit.slug}`} className={`${ui.btnPrimary} mt-5 text-xs`}>
            Back to {unit.name}
          </Link>
        </div>
      </UnitSection>
    );
  }

  const showToast = (msg: string) => {
    setErrMsg(null);
    setFeedback(msg);
    // Restart the timer so an earlier toast cannot clear a newer one.
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setFeedback(null), 4000);
  };

  const showError = (err: unknown) => {
    setFeedback(null);
    setErrMsg(err instanceof Error ? err.message : 'Action failed. Please check the fields and try again.');
  };

  const handleSaveProgram = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    if (pEnd <= pStart) {
      setFieldErrors({ 'prog-end': 'End time must be after the start time.' });
      return;
    }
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
      };
      if (editingProgId) {
        await api.updateProgram(editingProgId, payload);
        showToast('Program updated.');
      } else {
        await api.createProgram(unit.id, payload);
        showToast('Program created.');
      }
      setEditingProgId(null);
      setFormOpen('program', false);
      setPTitle('');
      setPDesc('');
      setPVenue('');
      setPMaxSeats('');
      await loadAdminData();
    } catch (err) {
      showError(err);
    }
  };

  const handleDeleteProgram = async (id: string) => {
    const prog = programs.find((p) => p.id === id);
    const ok = await confirm({
      title: 'Delete this program?',
      message: `${prog ? `"${prog.title}" and its` : 'This program and its'} RSVPs and attendance records will be permanently deleted. This cannot be undone.`,
      confirmLabel: 'Delete program',
    });
    if (!ok) return;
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
    const ok = await confirm({
      title: 'Reject this check-in?',
      message: 'The check-in submission will be rejected and no points will be awarded for it. This cannot be undone.',
      confirmLabel: 'Reject check-in',
    });
    if (!ok) return;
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
      });
      setCTitle('');
      setCBody('');
      setFormOpen('circular', false);
      await loadAdminData();
      showToast('Circular published.');
    } catch (err) {
      showError(err);
    }
  };

  const handleCreateUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingUpdateId) {
        // Upload first: on failure nothing is saved.
        let image_url: string | null | undefined;
        if (uImage) {
          setUploading(true);
          image_url = await uploadUnitImage(uImage, unit.id, 'updates');
        } else if (uRemoveImage) {
          image_url = null;
        }
        await api.updateUnitUpdate(editingUpdateId, { title: uTitle, body: uBody, update_type: uType, image_url });
      } else {
        setUploading(true);
        const image_url = uImage ? await uploadUnitImage(uImage, unit.id, 'updates') : null;
        await api.createUnitUpdate(unit.id, { title: uTitle, body: uBody, update_type: uType, image_url });
      }
      const wasEditing = Boolean(editingUpdateId);
      resetUpdateForm();
      await loadAdminData();
      showToast(wasEditing ? 'Update saved.' : 'Posted to unit feed.');
    } catch (err) {
      showError(err);
    } finally {
      setUploading(false);
    }
  };

  const resetUpdateForm = () => {
    setEditingUpdateId(null);
    setFormOpen('update', false);
    setUTitle('');
    setUBody('');
    setUType('update');
    setUImage(null);
    setUExistingImage(null);
    setURemoveImage(false);
    setImageInputKey((k) => k + 1);
  };

  const handleEditUpdate = (item: UnitUpdate) => {
    setEditingUpdateId(item.id);
    setFormOpen('update', true);
    setUTitle(item.title);
    setUBody(item.body);
    setUType(item.update_type);
    setUImage(null);
    setUExistingImage(item.image_url ?? null);
    setURemoveImage(false);
    setImageInputKey((k) => k + 1);
    setTimeout(() => document.getElementById('upd-title')?.focus(), 0);
  };

  const handleTogglePin = async (item: UnitUpdate) => {
    const pinning = !item.pinned_at;
    try {
      await api.setUnitUpdatePinned(item.id, pinning);
      await loadAdminData();
      showToast(pinning ? 'Update pinned. Any previously pinned update was unpinned.' : 'Update unpinned.');
    } catch (err) {
      showError(err);
    }
  };

  const handleDeleteUpdate = async (item: UnitUpdate) => {
    const ok = await confirm({
      title: 'Delete this update?',
      message: `The update "${item.title}" will be removed from the unit feed. This cannot be undone.`,
      confirmLabel: 'Delete update',
    });
    if (!ok) return;
    try {
      await api.deleteUnitUpdate(item.id);
      if (editingUpdateId === item.id) resetUpdateForm();
      await loadAdminData();
      showToast('Update deleted.');
    } catch (err) {
      showError(err);
    }
  };

  const handleAwardPoints = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    const pts = parseInt(ptAmount, 10);
    const pointsMessage = 'Select a member and enter positive points.';
    const pointsErrors: Record<string, string> = {};
    if (!ptUserId) pointsErrors['pt-member'] = pointsMessage;
    if (isNaN(pts) || pts <= 0) pointsErrors['pt-amount'] = pointsMessage;
    if (Object.keys(pointsErrors).length > 0) {
      setFieldErrors(pointsErrors);
      return;
    }
    try {
      await api.awardPoints(unit.id, {
        user_id: ptUserId,
        points: pts,
        reason: ptReason,
        source_type: ptSource,
        program_id: ptProgramId || null,
      });
      setPtReason('');
      await loadAdminData();
      setFormOpen('points', false);
      showToast(`Awarded +${pts} points.`);
    } catch (err) {
      showError(err);
    }
  };

  const resetRewardForm = () => {
    setEditingRewardId(null);
    setFormOpen('reward', false);
    setRTitle('');
    setRDesc('');
    setRCost('');
    setRStock('');
    setRStockOriginal(null);
    setRActive(true);
    setRImage(null);
    setRExistingImage(null);
    setRRemoveImage(false);
    setImageInputKey((k) => k + 1);
  };

  const handleSaveReward = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    const cost = Number(rCost);
    const stock = Number(rStock);
    const rewardErrors: Record<string, string> = {};
    if (!rTitle.trim()) rewardErrors['reward-title'] = 'Enter a title for the reward.';
    if (!/^\d{1,7}$/.test(rCost.trim()) || cost <= 0 || cost > MAX_REWARD_POINTS) {
      rewardErrors['reward-cost'] = `Price must be a whole number from 1 to ${MAX_REWARD_POINTS.toLocaleString()}.`;
    }
    if (!/^\d{1,7}$/.test(rStock.trim()) || stock > MAX_REWARD_STOCK) {
      rewardErrors['reward-stock'] = `Stock must be a whole number from 0 to ${MAX_REWARD_STOCK.toLocaleString()}.`;
    }
    if (Object.keys(rewardErrors).length > 0) {
      setFieldErrors(rewardErrors);
      return;
    }
    try {
      const input = { title: rTitle, description: rDesc, points_cost: cost, stock, is_active: rActive };
      if (editingRewardId) {
        // Only send stock if the admin changed it, so a stale form value cannot undo redemptions.
        const { stock: _unchanged, ...rest } = input;
        void _unchanged;
        let image_url: string | null | undefined;
        if (rImage) {
          setUploading(true);
          image_url = await uploadUnitImage(rImage, unit.id, 'rewards');
        } else if (rRemoveImage) {
          image_url = null;
        }
        await api.updateRewardItem(unit.id, editingRewardId, { ...(stock === rStockOriginal ? rest : input), image_url });
      } else {
        setUploading(true);
        const image_url = rImage ? await uploadUnitImage(rImage, unit.id, 'rewards') : null;
        await api.createRewardItem(unit.id, { ...input, image_url });
      }
      const wasEditing = Boolean(editingRewardId);
      resetRewardForm();
      await loadAdminData();
      showToast(wasEditing ? 'Reward updated.' : 'Reward added.');
    } catch (err) {
      showError(err);
    } finally {
      setUploading(false);
    }
  };

  const handleEditReward = (item: RewardItem) => {
    setEditingRewardId(item.id);
    setFormOpen('reward', true);
    setRTitle(item.title);
    setRDesc(item.description || '');
    setRCost(String(item.points_cost));
    setRStock(String(item.stock));
    setRStockOriginal(item.stock);
    setRActive(item.is_active);
    setRImage(null);
    setRExistingImage(item.image_url ?? null);
    setRRemoveImage(false);
    setImageInputKey((k) => k + 1);
  };

  const handleToggleReward = async (item: RewardItem) => {
    try {
      await api.setRewardItemActive(unit.id, item.id, !item.is_active);
      await loadAdminData();
      showToast(item.is_active ? 'Reward deactivated.' : 'Reward activated.');
    } catch (err) {
      showError(err);
    }
  };

  const handleDeleteReward = async (item: RewardItem) => {
    const ok = await confirm({
      title: 'Delete this reward?',
      message: `"${item.title}" will be removed from the rewards catalogue. Past redemptions are kept. This cannot be undone.`,
      confirmLabel: 'Delete reward',
    });
    if (!ok) return;
    try {
      await api.deleteRewardItem(unit.id, item.id);
      if (editingRewardId === item.id) resetRewardForm();
      await loadAdminData();
      showToast('Reward deleted.');
    } catch (err) {
      showError(err);
    }
  };

  const handleHandedOver = async (r: RewardRedemption) => {
    try {
      await api.markRedemptionHandedOver(unit.id, r.id);
      await loadAdminData();
      showToast('Marked as handed over.');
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
      });
      invalidateUnitCache();
      await reloadUnit();
      await refreshAuth();
      setFormOpen('settings', false);
      showToast('Unit settings saved.');
    } catch (err) {
      showError(err);
    }
  };

  const updateFormOpen = openForms.update || Boolean(editingUpdateId);
  const programFormOpen = openForms.program || Boolean(editingProgId);
  const rewardFormOpen = openForms.reward || Boolean(editingRewardId);
  const closeProgramForm = () => {
    setFormOpen('program', false);
    if (editingProgId) {
      setEditingProgId(null);
      setPTitle('');
      setPDesc('');
      setPVenue('');
    }
  };

  const adminReady = adminLoadedFor === unit.id;
  const totalRsvps = programs.reduce((acc, p) => acc + (p.rsvp_count ?? 0), 0);
  const currentMonthPrefix = (() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  })();
  const programsThisMonth = programs.filter((p) => p.date.startsWith(currentMonthPrefix)).length;

  const tabs: Array<{ id: AdminTab; label: string; icon: typeof Users }> = [
    { id: 'overview', label: 'Overview & Feed', icon: Megaphone },
    { id: 'programs', label: 'Programs & Check-In', icon: Calendar },
    { id: 'circulars', label: t('Circulars'), icon: FileText },
    { id: 'members', label: `Members (${pendingMembers.length} pending)`, icon: Users },
    { id: 'points', label: 'Points & Log', icon: Award },
    { id: 'rewards', label: t('Rewards'), icon: Gift },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <UnitSection>
      <div className="space-y-8">
        <div className="space-y-4">
          <SectionHero
            variant="arches"
            title="Unit Admin Dashboard"
            subtitle={`Committee controls scoped strictly to ${unit.name}.`}
          />

          <div role="tablist" aria-label="Unit admin sections" className="flex gap-2 overflow-x-auto rounded-2xl bg-ssf-subtle p-2">
            {tabs.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                    active
                      ? 'ssf-pill-active bg-ssf-blue font-bold text-white'
                      : 'text-ssf-ink hover:bg-white/70'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        {feedback && (
          <div role="status" className="rounded-2xl bg-ssf-green-tint px-4 py-3 text-sm font-medium text-ssf-green">
            {feedback}
          </div>
        )}
        {errMsg && (
          <div role="alert" className="rounded-2xl bg-ssf-danger-bg px-4 py-3 text-sm font-medium text-ssf-danger">
            {errMsg}
          </div>
        )}

        {!adminReady && tab !== 'settings' && (adminError ? (
          <ErrorNotice
            message={adminError}
            onRetry={() => {
              setAdminError(null);
              loadAdminData(false).then(() => {
                setAdminLoadedFor(unit.id);
              }).catch((err) => {
                setAdminError(err instanceof Error ? err.message : 'Failed to load admin data');
              });
            }}
          />
        ) : (
          <AdminPanelSkeleton />
        ))}

        {/* OVERVIEW TAB */}
        {adminReady && tab === 'overview' && (
          <div className="space-y-8">
            <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {[
                { label: 'Approved Members', value: approvedMembers.length },
                { label: 'Programs This Month', value: programsThisMonth },
                { label: 'Total Points Awarded', value: unit.total_points },
                { label: 'Total Program RSVPs', value: totalRsvps },
              ].map((stat) => (
                <div key={stat.label} className={ui.panel}>
                  <dd className="text-4xl font-bold tabular-nums text-ssf-ink">{stat.value}</dd>
                  <dt className="mt-1 text-xs font-medium text-ssf-muted">{stat.label}</dt>
                </div>
              ))}
            </dl>

            <div>
            <FormPill id="update-form" label="Post Update" open={updateFormOpen} onToggle={() => (updateFormOpen ? resetUpdateForm() : setFormOpen('update', true))} />
            {updateFormOpen && (
            <form id="update-form" onSubmit={handleCreateUpdate} className={`${ui.panel} mt-3`}>
              <h3 className="flex items-center gap-2.5 text-lg font-bold text-ssf-ink"><IconTile icon={Megaphone} />{editingUpdateId ? 'Edit Unit Update' : 'Post Unit Update or Shoutout'}</h3>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="upd-title" className={ui.label}>
                    Headline *
                  </label>
                  <input
                    id="upd-title"
                    type="text"
                    required
                    value={uTitle}
                    onChange={(e) => setUTitle(e.target.value)}
                    placeholder="Headline"
                    className={ui.input}
                  />
                </div>
                <div>
                  <label htmlFor="upd-type" className={ui.label}>
                    Post Type
                  </label>
                  <select
                    id="upd-type"
                    value={uType}
                    onChange={(e) => setUType(e.target.value as UnitUpdate['update_type'])}
                    className={ui.input}
                  >
                    <option value="update">General Update</option>
                    <option value="shoutout">Member Shoutout</option>
                    <option value="result">Competition Result</option>
                    <option value="photo">Photo Post</option>
                  </select>
                </div>
              </div>
              <div className="mt-4">
                <label htmlFor="upd-body" className={ui.label}>
                  Message *
                </label>
                <textarea
                  id="upd-body"
                  rows={2}
                  required
                  value={uBody}
                  onChange={(e) => setUBody(e.target.value)}
                  placeholder="Write a post for your unit timeline"
                  className={ui.textarea}
                />
              </div>
              <div className="mt-4">
                <label htmlFor="upd-image" className={ui.label}>Image (optional)</label>
                <input
                  key={imageInputKey}
                  id="upd-image"
                  type="file"
                  accept={ACCEPTED_TYPES.join(',')}
                  onChange={(e) => setUImage(e.target.files?.[0] ?? null)}
                  className={ui.input}
                />
                {editingUpdateId && uExistingImage && (
                  <div className="mt-2 flex items-center gap-3">
                    {!uRemoveImage && <FadeImage src={uExistingImage} alt="" frameClassName="h-16 w-16 rounded" />}
                    <label className="flex min-h-[44px] items-center gap-2 text-sm text-ssf-ink">
                      <input type="checkbox" checked={uRemoveImage} onChange={(e) => setURemoveImage(e.target.checked)} className="h-4 w-4" />
                      Remove current image
                    </label>
                  </div>
                )}
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="submit" disabled={uploading} className={`${ui.btnPrimary} text-xs`}>
                  {uploading ? 'Uploading...' : editingUpdateId ? 'Save Changes' : 'Post to Unit Feed'}
                </button>
                <button type="button" onClick={resetUpdateForm} className={`${ui.btnSecondary} text-xs`}>
                  {t('Cancel')}
                </button>
              </div>
            </form>
            )}
            </div>

            <section className={ui.panel}>
              <h3 className="flex items-center gap-2.5 text-lg font-bold text-ssf-ink"><IconTile icon={Newspaper} />Posted Updates ({unitUpdates.length})</h3>
              {unitUpdates.length === 0 ? (
                <div className="mt-3">
                  <EmptyState
                    illustration={<EmptyInbox />}
                    compact
                    title="No updates yet"
                    description="Nothing posted yet."
                  />
                </div>
              ) : (
                <div className="mt-3 grid gap-2.5">
                  {unitUpdates.map((item) => (
                    <CollapsibleRow
                      key={item.id}
                      label={item.update_type}
                      icon={Megaphone}
                      title={item.title}
                      date={formatDateShort(item.created_at)}
                      datePill={
                        item.pinned_at ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-ssf-green">
                            <Pin className="h-3 w-3" aria-hidden="true" />
                            Pinned
                          </span>
                        ) : undefined
                      }
                    >
                      {item.body?.trim() && (
                        <p className="whitespace-pre-line break-words text-xs leading-relaxed text-ssf-muted">{item.body}</p>
                      )}
                      <p className="mt-1 text-[11px] text-ssf-muted">{formatDate(item.created_at)}</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => void handleTogglePin(item)}
                          className={`${ui.btnSecondary} text-xs`}
                          aria-label={`${item.pinned_at ? 'Unpin' : 'Pin'} ${item.title}`}
                        >
                          {item.pinned_at ? (
                            <PinOff className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <Pin className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          {item.pinned_at ? 'Unpin' : 'Pin'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleEditUpdate(item)}
                          className={`${ui.btnSecondary} text-xs`}
                          aria-label={`Edit ${item.title}`}
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteUpdate(item)}
                          className={ui.btnDanger}
                          aria-label={`Delete ${item.title}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Delete
                        </button>
                      </div>
                    </CollapsibleRow>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* PROGRAMS & ATTENDANCE TAB */}
        {adminReady && tab === 'programs' && (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="min-w-0 space-y-8 lg:col-span-5">
              <div>
              <FormPill id="program-form" label="Create Program" open={programFormOpen} onToggle={() => (programFormOpen ? closeProgramForm() : setFormOpen('program', true))} />
              {programFormOpen && (
              <form id="program-form" onSubmit={handleSaveProgram} className={`${ui.panel} mt-3`}>
                <h3 className="flex items-center gap-2.5 text-lg font-bold text-ssf-ink">
                  <IconTile icon={Plus} />
                  {editingProgId ? 'Edit Program' : 'Create Program'}
                </h3>
                <div className="mt-4 space-y-4">
                  <div>
                    <label htmlFor="prog-title" className={ui.label}>
                      Program Title *
                    </label>
                    <input
                      id="prog-title"
                      type="text"
                      required
                      value={pTitle}
                      onChange={(e) => setPTitle(e.target.value)}
                      placeholder="Program Title *"
                      className={ui.input}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="prog-cat" className={ui.label}>
                        Category
                      </label>
                      <input
                        id="prog-cat"
                        type="text"
                        value={pCat}
                        onChange={(e) => setPCat(e.target.value)}
                        placeholder="Category"
                        className={ui.input}
                      />
                    </div>
                    <div>
                      <label htmlFor="prog-seats" className={ui.label}>
                        Max Seats
                      </label>
                      <input
                        id="prog-seats"
                        type="number"
                        min={1}
                        value={pMaxSeats}
                        onChange={(e) => setPMaxSeats(e.target.value)}
                        placeholder="Optional"
                        className={ui.input}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    <div className="col-span-2 sm:col-span-1">
                      <label htmlFor="prog-date" className={ui.label}>
                        Date *
                      </label>
                      <input
                        id="prog-date"
                        type="date"
                        required
                        value={pDate}
                        onChange={(e) => setPDate(e.target.value)}
                        className="min-h-[44px] w-full rounded-xl border border-ssf-border bg-ssf-card px-2 py-2 text-xs text-ssf-ink focus:border-ssf-green focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="prog-start" className={ui.label}>
                        Start *
                      </label>
                      <input
                        id="prog-start"
                        type="time"
                        required
                        value={pStart}
                        onChange={(e) => {
                          setPStart(e.target.value);
                          clearFieldError('prog-end');
                        }}
                        className="min-h-[44px] w-full rounded-xl border border-ssf-border bg-ssf-card px-2 py-2 text-xs text-ssf-ink focus:border-ssf-green focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="prog-end" className={ui.label}>
                        End *
                      </label>
                      <input
                        id="prog-end"
                        type="time"
                        required
                        value={pEnd}
                        onChange={(e) => {
                          setPEnd(e.target.value);
                          clearFieldError('prog-end');
                        }}
                        {...fieldErrorProps('prog-end', fieldErrors['prog-end'])}
                        className="min-h-[44px] w-full rounded-xl border border-ssf-border bg-ssf-card px-2 py-2 text-xs text-ssf-ink focus:border-ssf-green focus:outline-none"
                      />
                      <FieldError id="prog-end" message={fieldErrors['prog-end']} />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="prog-venue" className={ui.label}>
                      Venue *
                    </label>
                    <input
                      id="prog-venue"
                      type="text"
                      required
                      value={pVenue}
                      onChange={(e) => setPVenue(e.target.value)}
                      placeholder="Venue *"
                      className={ui.input}
                    />
                  </div>
                  <div>
                    <label htmlFor="prog-desc" className={ui.label}>
                      Description
                    </label>
                    <textarea
                      id="prog-desc"
                      rows={3}
                      value={pDesc}
                      onChange={(e) => setPDesc(e.target.value)}
                      placeholder="Short description"
                      className={ui.textarea}
                    />
                  </div>
                  <div className="flex gap-2">
                    <button type="submit" className={`${ui.btnPrimary} flex-1 text-xs`}>
                      {editingProgId ? 'Save Changes' : 'Publish Program'}
                    </button>
                    <button type="button" onClick={closeProgramForm} className={`${ui.btnSecondary} text-xs`}>
                      {t('Cancel')}
                    </button>
                  </div>
                </div>
              </form>
              )}
              </div>

              <div>
                <h3 className="flex items-center gap-2.5 text-lg font-bold text-ssf-ink"><IconTile icon={Calendar} />Unit Programs ({programs.length})</h3>
                {programs.length === 0 ? (
                  <div className="mt-3">
                    <EmptyState
                      illustration={<NoPrograms />}
                      title="No programs created yet"
                      description="Use the form above to add your unit's first program."
                    />
                  </div>
                ) : (
                  <div className="mt-3 grid gap-2.5">
                    {programs.map((p) => (
                      <CollapsibleRow
                        key={p.id}
                        label={p.category || 'Program'}
                        icon={Calendar}
                        title={p.title}
                        date={formatDateShort(p.date)}
                        meta={`${formatDateTime(p.date, p.start_time)}, ${p.rsvp_count ?? 0} RSVPs`}
                      >
                        <p className="text-xs text-ssf-muted">
                          {formatDateTime(p.date, p.start_time)}, {p.rsvp_count ?? 0} RSVPs
                        </p>
                        {p.venue && <p className="mt-0.5 break-words text-xs text-ssf-muted">{p.venue}</p>}
                        {p.description?.trim() && (
                          <p className="mt-1.5 whitespace-pre-line break-words text-xs leading-relaxed text-ssf-muted">
                            {p.description}
                          </p>
                        )}
                        <div className="mt-3 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => loadAttendancePanel(p)}
                            className={`${ui.btnPrimary} text-xs`}
                          >
                            <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />
                            Attendance &amp; Check-In
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingProgId(p.id);
                              setFormOpen('program', true);
                              setPTitle(p.title);
                              setPDesc(p.description);
                              setPCat(p.category);
                              setPDate(p.date);
                              setPStart(p.start_time);
                              setPEnd(p.end_time);
                              setPVenue(p.venue);
                              setPMaxSeats(p.max_seats ? String(p.max_seats) : '');
                            }}
                            className={`${ui.btnSecondary} text-xs`}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProgram(p.id)}
                            aria-label={`Delete ${p.title}`}
                            className={ui.btnDanger}
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Delete
                          </button>
                        </div>
                      </CollapsibleRow>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Attendance & Check-In Panel */}
            <div className="min-w-0 lg:col-span-7">
              {!activeProgram ? (
                <EmptyState
                  illustration={<NoPrograms />}
                  title="Select a program to take attendance"
                  description="Choose Attendance & Check-In on any unit program to tick attended members or generate a venue Check-In Code."
                />
              ) : (
                <div className={`${ui.panel} space-y-6 p-6`}>
                  <div className={ui.sectionHeader}>
                    <p className="text-xs font-bold uppercase tracking-wider text-ssf-green">
                      Attendance and Venue Check-In
                    </p>
                    <h3 className="mt-1 break-words text-xl font-bold text-ssf-ink">
                      {activeProgram.title}
                    </h3>
                  </div>

                  {/* Check-in Code & QR */}
                  <div className="border-b border-ssf-divider pb-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="flex items-center gap-1.5 text-sm font-bold text-ssf-ink">
                          <QrCode className="h-4 w-4 text-ssf-green" aria-hidden="true" />
                          Live Venue Check-In Code
                        </p>
                        <p className="text-xs text-ssf-muted">
                          Expires 2 hours after program ends ({formatTime(activeProgram.end_time)} + 2h).
                        </p>
                      </div>
                      <button type="button" onClick={handleGenerateCode} className={`${ui.btnPrimary} text-xs`}>
                        {checkInCode ? 'Regenerate Code' : 'Generate Check-In Code'}
                      </button>
                    </div>

                    {checkInCode && (
                      <div className="mt-4 flex flex-wrap items-center gap-4 rounded-xl border border-ssf-border bg-ssf-subtle p-4">
                        <QRCodeSVG
                          value={`${window.location.origin}/u/${unit.slug}/programs/${activeProgram.id}?code=${checkInCode.code}`}
                          size={96}
                        />
                        <div className="min-w-0 break-words">
                          <p className="text-xs text-ssf-muted">Share this code at the venue:</p>
                          <p className="mt-0.5 font-mono text-2xl font-extrabold tracking-widest text-ssf-green">
                            {checkInCode.code}
                          </p>
                          <p className="mt-1 text-[11px] text-ssf-muted">
                            Expires: {formatDateTime(checkInCode.expires_at)}
                          </p>
                        </div>
                      </div>
                    )}

                    {checkInSubs.length > 0 && (
                      <div className="mt-4 border-t border-ssf-divider pt-3">
                        <p className="text-xs font-bold uppercase text-ssf-muted">Venue Check-In Requests</p>
                        <div className={`mt-2 ${ui.dividerList}`}>
                          {checkInSubs.map((sub) => (
                            <div key={sub.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-xs">
                              <span className="min-w-0 flex-1 basis-40 break-words">
                                <strong className="text-ssf-ink">
                                  {sub.user_name || memberNameById[sub.user_id] || sub.user_id}
                                </strong>{' '}
                                entered <code>{sub.code_entered}</code> ({sub.status})
                              </span>
                              {sub.status === 'pending' && (
                                <div className="flex gap-2">
                                  <button
                                    type="button"
                                    onClick={() => handleConfirmSubmission(sub.id)}
                                    className="min-h-[44px] sm:min-h-[36px] rounded-[8px] bg-ssf-green px-3 py-1 font-semibold text-white"
                                  >
                                    {t('Confirm')}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleRejectSubmission(sub.id)}
                                    className="min-h-[44px] sm:min-h-[36px] rounded-[8px] border border-ssf-border bg-ssf-card px-3 py-1 font-semibold text-ssf-ink"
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
                    <h4 className="text-sm font-bold text-ssf-ink">
                      Mark Attendance Checklist (+10 pts, +5 if RSVP&apos;d)
                    </h4>
                    <div className={`mt-3 ${ui.dividerList}`}>
                      {approvedMembers.map((m) => {
                        const marked = attendances.some((a) => a.user_id === m.user_id);
                        return (
                          <div key={m.user_id} className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0 break-words">
                              <p className="text-sm font-bold text-ssf-ink">{m.full_name}</p>
                              <p className="text-[11px] tabular-nums text-ssf-muted">
                                {m.level}, {m.total_points ?? 0} pts
                              </p>
                            </div>
                            {marked ? (
                              <span className="inline-flex min-h-[40px] items-center gap-1 rounded-[8px] border border-ssf-border bg-ssf-subtle px-3 py-1.5 text-xs font-bold text-ssf-green">
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                {t('Attended')}
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleMarkAttendance(m.user_id)}
                                className={`${ui.btnPrimary} text-xs`}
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
        {adminReady && tab === 'circulars' && (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-5">
            <FormPill id="circular-form" label="Create Circular" open={openForms.circular} onToggle={() => setFormOpen('circular', !openForms.circular)} />
            {openForms.circular && (
            <form id="circular-form" onSubmit={handleCreateCircular} className={`${ui.panel} mt-3 space-y-4`}>
              <h3 className="flex items-center gap-2.5 text-lg font-bold text-ssf-ink"><IconTile icon={FileText} />Publish Circular or Notice</h3>
              <div>
                <label htmlFor="circ-title" className={ui.label}>
                  Circular Title *
                </label>
                <input
                  id="circ-title"
                  type="text"
                  required
                  value={cTitle}
                  onChange={(e) => setCTitle(e.target.value)}
                  placeholder="Enter circular title"
                  className={ui.input}
                />
              </div>
              <div>
                <label htmlFor="circ-cat" className={ui.label}>
                  Category
                </label>
                <input
                  id="circ-cat"
                  type="text"
                  value={cCat}
                  onChange={(e) => setCCat(e.target.value)}
                  placeholder="Committee Notice, Volunteer Call"
                  className={ui.input}
                />
              </div>
              <div>
                <label htmlFor="circ-body" className={ui.label}>
                  Notice Text *
                </label>
                <textarea
                  id="circ-body"
                  rows={4}
                  required
                  value={cBody}
                  onChange={(e) => setCBody(e.target.value)}
                  placeholder="Full notice details"
                  className={ui.textarea}
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="submit" className={`${ui.btnPrimary} flex-1 text-xs`}>
                  Publish Circular
                </button>
                <button type="button" onClick={() => setFormOpen('circular', false)} className={`${ui.btnSecondary} text-xs`}>
                  {t('Cancel')}
                </button>
              </div>
            </form>
            )}
            </div>

            <div className="min-w-0 lg:col-span-7">
              {circulars.length === 0 ? (
                <EmptyState
                  illustration={<NoCirculars />}
                  title="No circulars published yet"
                  description="Use the form on the left to publish an official circular or notice for your unit."
                />
              ) : (
                <div className="grid gap-2.5">
                  {circulars.map((c) => (
                    <CollapsibleRow
                      key={c.id}
                      label={c.category}
                      icon={FileText}
                      title={c.title}
                      date={formatDateShort(c.published_at)}
                      accentClassName="border-ssf-blue"
                    >
                      <p className="text-[11px] text-ssf-muted">Published {formatDate(c.published_at)}</p>
                      {c.body?.trim() && (
                        <p className="mt-1.5 whitespace-pre-line break-words text-xs leading-relaxed text-ssf-muted">{c.body}</p>
                      )}
                      <div className="mt-3">
                        <button
                          type="button"
                          aria-label={`Delete ${c.title}`}
                          onClick={async () => {
                            const ok = await confirm({
                              title: 'Delete this circular?',
                              message: `The circular "${c.title}" will be permanently deleted. This cannot be undone.`,
                              confirmLabel: 'Delete circular',
                            });
                            if (!ok) return;
                            try {
                              await api.deleteCircular(c.id);
                              await loadAdminData();
                              showToast('Circular deleted.');
                            } catch (err) {
                              showError(err);
                            }
                          }}
                          className={ui.btnDanger}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Delete
                        </button>
                      </div>
                    </CollapsibleRow>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* MEMBERS TAB */}
        {adminReady && tab === 'members' && (
          <div className="space-y-8">
            {pendingMembers.length > 0 && (
              <section className={ui.panel}>
                <h3 className="flex items-center gap-2.5 text-lg font-bold text-ssf-ink">
                  <IconTile icon={UserPlus} tone="blue" />
                  Pending Join Requests ({pendingMembers.length})
                </h3>
                <div className={`mt-3 ${ui.dividerList}`}>
                  {pendingMembers.map((m) => (
                    <div key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-3.5">
                      <span className="flex min-w-0 items-center gap-2.5">
                        <Avatar name={m.full_name} />
                        <span className="min-w-0 break-words text-sm font-bold text-ssf-ink">{m.full_name}</span>
                      </span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await api.updateMemberStatusOrRole(unit.id, m.id, { status: 'approved' });
                              await loadAdminData();
                              showToast(`${m.full_name} approved.`);
                            } catch (err) {
                              showError(err);
                            }
                          }}
                          className={`${ui.btnPrimary} text-xs`}
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const ok = await confirm({
                              title: 'Reject this join request?',
                              message: `${m.full_name || 'This person'}'s request to join ${unit.name} will be rejected. This cannot be undone.`,
                              confirmLabel: 'Reject request',
                            });
                            if (!ok) return;
                            try {
                              await api.updateMemberStatusOrRole(unit.id, m.id, { status: 'rejected' });
                              await loadAdminData();
                              showToast('Request rejected.');
                            } catch (err) {
                              showError(err);
                            }
                          }}
                          className={`${ui.btnSecondary} text-xs`}
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <section>
              <h3 className="flex items-center gap-2.5 text-lg font-bold text-ssf-ink">
                <IconTile icon={Users} />
                Approved Members ({approvedMembers.length})
              </h3>
              <div className="mt-4 grid gap-2.5">
                {approvedMembers.map((m) => (
                  <CollapsibleRow
                    key={m.id}
                    label={m.role}
                    icon={Users}
                    title={m.full_name || 'Unnamed member'}
                    trailing={m.level ? <LevelBadge level={m.level} /> : undefined}
                  >
                    <p className="text-[11px] tabular-nums text-ssf-muted">
                      {m.level ? `${m.level}, ` : ''}
                      {m.total_points ?? 0} pts
                    </p>
                    {m.user_id !== user.id && (
                      <div className="mt-3">
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={async () => {
                              const nextRole = m.role === 'admin' ? 'member' : 'admin';
                              const ok = await confirm({
                                title: nextRole === 'admin' ? 'Make this member a Unit Admin?' : 'Remove admin rights?',
                                message:
                                  nextRole === 'admin'
                                    ? `${m.full_name || 'This member'} will be able to manage all of ${unit.name}, including programs, circulars, members and rewards.`
                                    : `${m.full_name || 'This member'} will lose admin rights for ${unit.name} and become a regular member.`,
                                confirmLabel: nextRole === 'admin' ? 'Make admin' : 'Remove admin',
                                variant: nextRole === 'admin' ? 'default' : 'danger',
                              });
                              if (!ok) return;
                              try {
                                await api.updateMemberStatusOrRole(unit.id, m.id, { role: nextRole });
                                await loadAdminData();
                                showToast(`Updated ${m.full_name} role to ${nextRole}.`);
                              } catch (err) {
                                showError(err);
                              }
                            }}
                            className={`${ui.btnSecondary} text-xs`}
                          >
                            {m.role === 'admin' ? 'Remove Admin' : 'Make Unit Admin'}
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              const ok = await confirm({
                                title: 'Remove this member?',
                                message: `${m.full_name || 'This member'} will be removed from ${unit.name} and lose access to the unit. This cannot be undone.`,
                                confirmLabel: 'Remove member',
                              });
                              if (!ok) return;
                              try {
                                await api.removeUnitMember(unit.id, m.id);
                                await loadAdminData();
                                await refreshAuth();
                                showToast(`${m.full_name || 'Member'} removed from ${unit.name}.`);
                              } catch (err) {
                                showError(err);
                              }
                            }}
                            className={`${ui.btnDanger} text-xs`}
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    )}
                  </CollapsibleRow>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* POINTS & LOG TAB */}
        {adminReady && tab === 'points' && (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-5">
            <FormPill id="points-form" label="Award Points" open={openForms.points} onToggle={() => setFormOpen('points', !openForms.points)} />
            {openForms.points && (
            <form id="points-form" onSubmit={handleAwardPoints} className={`${ui.panel} mt-3 space-y-4`}>
              <h3 className="flex items-center gap-2.5 text-lg font-bold text-ssf-ink"><IconTile icon={Award} />Award Points (Admin Only)</h3>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPtSource('volunteer');
                    setPtAmount('20');
                    setPtReason('Volunteered / helped organise program');
                  }}
                  className={`${ui.btnSecondary} text-xs`}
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
                  className="inline-flex min-h-[44px] items-center rounded-xl border border-ssf-blue-border bg-ssf-blue-tint px-3.5 py-2 text-xs font-semibold text-ssf-blue-dark hover:border-ssf-blue-dark"
                >
                  +30 Led / Won
                </button>
              </div>
              <div>
                <label htmlFor="pt-member" className={ui.label}>
                  Member *
                </label>
                <select id="pt-member" value={ptUserId} onChange={(e) => { setPtUserId(e.target.value); clearFieldError('pt-member'); }} {...fieldErrorProps('pt-member', fieldErrors['pt-member'])} className={ui.input}>
                  {approvedMembers.map((m) => (
                    <option key={m.user_id} value={m.user_id}>
                      {m.full_name} ({m.total_points ?? 0} pts)
                    </option>
                  ))}
                </select>
                <FieldError id="pt-member" message={fieldErrors['pt-member']} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="pt-source" className={ui.label}>
                    Source Type *
                  </label>
                  <select
                    id="pt-source"
                    value={ptSource}
                    onChange={(e) => setPtSource(e.target.value as PointSourceType)}
                    className={ui.input}
                  >
                    <option value="volunteer">Volunteer (+20)</option>
                    <option value="lead">Led Program (+30)</option>
                    <option value="win">Won / Performed (+30)</option>
                    <option value="manual">Manual Adjustment</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="pt-amount" className={ui.label}>
                    Points *
                  </label>
                  <input
                    id="pt-amount"
                    type="number"
                    required
                    min={1}
                    max={500}
                    value={ptAmount}
                    onChange={(e) => {
                      setPtAmount(e.target.value);
                      clearFieldError('pt-amount');
                    }}
                    {...fieldErrorProps('pt-amount', fieldErrors['pt-amount'])}
                    className={ui.input}
                  />
                  <FieldError id="pt-amount" message={fieldErrors['pt-amount']} />
                </div>
              </div>
              <div>
                <label htmlFor="pt-prog" className={ui.label}>
                  Related Program (optional)
                </label>
                <select id="pt-prog" value={ptProgramId} onChange={(e) => setPtProgramId(e.target.value)} className={ui.input}>
                  <option value="">None / General unit contribution</option>
                  {programs.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="pt-reason" className={ui.label}>
                  Reason *
                </label>
                <input
                  id="pt-reason"
                  type="text"
                  required
                  value={ptReason}
                  onChange={(e) => setPtReason(e.target.value)}
                  placeholder="Reason for awarding points"
                  className={ui.input}
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="submit" className={`${ui.btnPrimary} flex-1 text-xs`}>
                  Award Points
                </button>
                <button type="button" onClick={() => setFormOpen('points', false)} className={`${ui.btnSecondary} text-xs`}>
                  {t('Cancel')}
                </button>
              </div>
            </form>
            )}
            </div>

            <div className="min-w-0 lg:col-span-7">
              <h3 className="flex items-center gap-2.5 text-lg font-bold text-ssf-ink"><IconTile icon={ClipboardList} />Points Audit Log</h3>
              <p className="text-xs text-ssf-muted">Every point award records the member, reason, and awarding admin.</p>
              {pointsLog.length === 0 ? (
                <div className="mt-4">
                  <EmptyState
                    illustration={<NoPoints />}
                    title="No points awarded yet"
                    description="Confirmed program attendances and admin awards will appear in this audit log."
                  />
                </div>
              ) : (
                <div className="mt-4 grid gap-2.5">
                  {pointsLog.map((log) => (
                    <CollapsibleRow
                      key={log.id}
                      label={log.source_type}
                      icon={Award}
                      title={log.user_name || memberNameById[log.user_id] || log.user_id}
                      date={formatDateShort(log.created_at)}
                      meta={log.reason}
                      trailing={<span className="text-sm font-bold tabular-nums text-ssf-green">+{log.points}</span>}
                    >
                      <p className="break-words text-xs text-ssf-ink">{log.reason}</p>
                      <p className="mt-1 text-[11px] text-ssf-muted">
                        {formatDate(log.created_at)}, By{' '}
                        {log.awarded_by_name || memberNameById[log.awarded_by] || 'Admin'}
                      </p>
                    </CollapsibleRow>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* REWARDS TAB */}
        {adminReady && tab === 'rewards' && rewardsError && (
          <ErrorNotice message={`Could not load rewards: ${rewardsError}`} onRetry={() => void loadAdminData(false)} />
        )}
        {adminReady && tab === 'rewards' && !rewardsError && (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-5">
            <FormPill id="reward-form" label="Add Reward" open={rewardFormOpen} onToggle={() => (rewardFormOpen ? resetRewardForm() : setFormOpen('reward', true))} />
            {rewardFormOpen && (
            <form id="reward-form" onSubmit={handleSaveReward} className={`${ui.panel} mt-3 space-y-4`}>
              <h3 className="flex items-center gap-2.5 text-lg font-bold text-ssf-ink">
                <IconTile icon={Gift} />
                {editingRewardId ? 'Edit Reward' : 'Add Reward'}
              </h3>
              <div>
                <label htmlFor="reward-title" className={ui.label}>Title</label>
                <input id="reward-title" required value={rTitle} onChange={(e) => { setRTitle(e.target.value); clearFieldError('reward-title'); }} {...fieldErrorProps('reward-title', fieldErrors['reward-title'])} className={ui.input} />
                <FieldError id="reward-title" message={fieldErrors['reward-title']} />
              </div>
              <div>
                <label htmlFor="reward-desc" className={ui.label}>Description (optional)</label>
                <textarea id="reward-desc" rows={3} value={rDesc} onChange={(e) => setRDesc(e.target.value)} className={ui.textarea} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="reward-cost" className={ui.label}>Price (points)</label>
                  <input id="reward-cost" required type="number" min={1} max={MAX_REWARD_POINTS} step={1} inputMode="numeric" value={rCost} onChange={(e) => { setRCost(e.target.value); clearFieldError('reward-cost'); }} {...fieldErrorProps('reward-cost', fieldErrors['reward-cost'])} className={ui.input} />
                  <FieldError id="reward-cost" message={fieldErrors['reward-cost']} />
                </div>
                <div>
                  <label htmlFor="reward-stock" className={ui.label}>Stock</label>
                  <input id="reward-stock" required type="number" min={0} max={MAX_REWARD_STOCK} step={1} inputMode="numeric" value={rStock} onChange={(e) => { setRStock(e.target.value); clearFieldError('reward-stock'); }} {...fieldErrorProps('reward-stock', fieldErrors['reward-stock'])} className={ui.input} />
                  <FieldError id="reward-stock" message={fieldErrors['reward-stock']} />
                </div>
              </div>
              <div>
                <label htmlFor="reward-image" className={ui.label}>Image (optional)</label>
                <input
                  key={imageInputKey}
                  id="reward-image"
                  type="file"
                  accept={ACCEPTED_TYPES.join(',')}
                  onChange={(e) => setRImage(e.target.files?.[0] ?? null)}
                  className={ui.input}
                />
                {editingRewardId && rExistingImage && (
                  <div className="mt-2 flex items-center gap-3">
                    {!rRemoveImage && <FadeImage src={rExistingImage} alt="" frameClassName="h-16 w-16 rounded" />}
                    <label className="flex min-h-[44px] items-center gap-2 text-sm text-ssf-ink">
                      <input type="checkbox" checked={rRemoveImage} onChange={(e) => setRRemoveImage(e.target.checked)} className="h-4 w-4" />
                      Remove current image
                    </label>
                  </div>
                )}
              </div>
              <label className="flex min-h-[44px] items-center gap-2 text-sm font-medium text-ssf-ink">
                <input type="checkbox" checked={rActive} onChange={(e) => setRActive(e.target.checked)} className="h-4 w-4" />
                Active (visible and redeemable)
              </label>
              <div className="flex flex-wrap gap-2">
                <button type="submit" disabled={uploading} className={ui.btnPrimary}>
                  {uploading ? 'Uploading...' : editingRewardId ? 'Save Changes' : 'Add Reward'}
                </button>
                <button type="button" onClick={resetRewardForm} className={ui.btnSecondary}>
                  {t('Cancel')}
                </button>
              </div>
            </form>
            )}
            </div>

            <div className="min-w-0 space-y-8 lg:col-span-7">
              <section>
                <h3 className={`flex items-center gap-2.5 text-lg font-bold text-ssf-ink ${ui.sectionHeader}`}><IconTile icon={Package} />Reward Items ({rewardItems.length})</h3>
                {rewardItems.length === 0 ? (
                  <EmptyState
                    illustration={<NoRewards />}
                    title="No rewards yet"
                    description="Use the form to add the first reward. Members can redeem active rewards with their points."
                  />
                ) : (
                  <div className={ui.dividerList}>
                    {rewardItems.map((item) => (
                      <div key={item.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                          <p className="break-words text-base font-bold text-ssf-ink">{item.title}</p>
                          {item.description && (
                            <p className="mt-0.5 break-words text-xs text-ssf-muted">{item.description}</p>
                          )}
                          <p className="mt-1 text-xs tabular-nums text-ssf-muted">
                            {item.points_cost} pts, {item.stock} in stock,{' '}
                            <span className={item.is_active ? 'font-semibold text-ssf-green' : 'font-semibold'}>
                              {item.is_active ? 'Active' : 'Inactive'}
                            </span>
                          </p>
                        </div>
                        <div className="flex shrink-0 flex-wrap gap-2">
                          <button type="button" onClick={() => handleEditReward(item)} className={`${ui.btnSecondary} text-xs`}>
                            Edit
                          </button>
                          <button type="button" onClick={() => void handleToggleReward(item)} className={`${ui.btnSecondary} text-xs`}>
                            {item.is_active ? 'Deactivate' : 'Activate'}
                          </button>
                          <button type="button" onClick={() => void handleDeleteReward(item)} className={ui.btnDanger}>
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section>
                <h3 className={`flex items-center gap-2.5 text-lg font-bold text-ssf-ink ${ui.sectionHeader}`}><IconTile icon={Ticket} />Redemptions ({redemptions.length})</h3>
                {redemptions.length === 0 ? (
                  <EmptyState
                    illustration={<NoRewards />}
                    title="No redemptions yet"
                    description="When members redeem rewards, they will appear here so you can hand them over."
                  />
                ) : (
                  <div className="mt-3 grid gap-2.5">
                    {redemptions.map((r) => (
                      <CollapsibleRow
                        key={r.id}
                        label={r.status === 'handed_over' ? 'Handed over' : 'Pending handover'}
                        icon={Gift}
                        title={r.item_title}
                        date={formatDateShort(r.created_at)}
                        meta={`${r.user_name}, ${r.points_cost} pts`}
                        accentClassName={r.status === 'pending' ? 'border-ssf-blue' : 'border-ssf-green'}
                      >
                        <p className="text-xs tabular-nums text-ssf-muted">
                          {r.user_name}, {r.points_cost} pts, {formatDate(r.created_at)}
                        </p>
                        <p className="mt-0.5 text-xs font-semibold text-ssf-muted">
                          {r.status === 'handed_over'
                            ? `Handed over${r.handed_over_at ? ` on ${formatDate(r.handed_over_at)}` : ''}`
                            : 'Pending handover'}
                        </p>
                        {r.status === 'pending' && (
                          <div className="mt-3">
                            <button type="button" onClick={() => void handleHandedOver(r)} className={`${ui.btnPrimary} text-xs`}>
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              Mark handed over
                            </button>
                          </div>
                        )}
                      </CollapsibleRow>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </div>
        )}

        {/* UNIT SETTINGS TAB */}
        {tab === 'settings' && (
          <div className="max-w-2xl">
          <FormPill id="settings-form" label="Edit Unit Settings" open={openForms.settings} onToggle={() => setFormOpen('settings', !openForms.settings)} />
          {openForms.settings && (
          <form id="settings-form" onSubmit={handleSaveSettings} className={`mt-3 space-y-4 p-6 ${ui.panel}`}>
            <h3 className="flex items-center gap-2.5 text-lg font-bold text-ssf-ink"><IconTile icon={Settings} />Unit Settings</h3>
            <div>
              <label htmlFor="set-name" className={ui.label}>
                {t('Unit Name')}
              </label>
              <input id="set-name" type="text" required value={sName} onChange={(e) => setSName(e.target.value)} className={ui.input} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="set-district" className={ui.label}>
                  District (Tag)
                </label>
                <select id="set-district" value={sDistrict} onChange={(e) => setSDistrict(e.target.value)} className={ui.input}>
                  {KERALA_DISTRICTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="set-division" className={ui.label}>
                  Division / Sector
                </label>
                <input id="set-division" type="text" value={sDivision} onChange={(e) => setSDivision(e.target.value)} className={ui.input} />
              </div>
            </div>
            <div>
              <label htmlFor="set-desc" className={ui.label}>
                Description
              </label>
              <textarea id="set-desc" rows={3} value={sDesc} onChange={(e) => setSDesc(e.target.value)} className={ui.textarea} />
            </div>
            <div>
              <span className={ui.label}>Theme Colour</span>
              <div className="mt-1 flex gap-2">
                {THEME_COLOURS.map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => setSColour(c.value)}
                    aria-label={c.name}
                    className={`h-11 w-11 sm:h-8 sm:w-8 rounded-full border-2 ${
                      sColour === c.value ? 'scale-110 border-ssf-ink' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: c.value }}
                    title={c.name}
                  />
                ))}
              </div>
            </div>
            <div>
              <label htmlFor="set-wa" className={ui.label}>
                Contact WhatsApp
              </label>
              <input id="set-wa" type="tel" value={sWhatsapp} onChange={(e) => setSWhatsapp(e.target.value)} className={ui.input} />
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="submit" className={ui.btnPrimary}>
                Save Settings
              </button>
              <button type="button" onClick={() => setFormOpen('settings', false)} className={ui.btnSecondary}>
                {t('Cancel')}
              </button>
            </div>
          </form>
          )}
          </div>
        )}

        {tab === 'settings' && (
          <div className={`max-w-2xl space-y-3 p-6 ${ui.panel}`}>
            <h3 className="flex items-center gap-2.5 text-lg font-bold text-ssf-ink"><IconTile icon={Building2} tone="blue" />SSF Hub Directory</h3>
            <p className="text-sm text-ssf-muted">
              Need to check other SSF units across Kerala? Browse the public unit directory without changing
              your home dashboard.
            </p>
            <div>
              <Link to="/units" className={ui.btnSecondary}>
                Browse all SSF units
              </Link>
            </div>
          </div>
        )}

        {tab === 'settings' && (
          <div className="max-w-2xl rounded-2xl border border-ssf-danger-border bg-ssf-danger-bg p-5 sm:p-6">
            <h3 className="text-base font-bold text-ssf-danger">Danger zone</h3>
            <p className="mt-1 text-sm text-ssf-muted">
              Dissolving permanently deletes this unit with its programs, circulars, updates, rewards, points,
              memberships and images. Members are freed to join another unit. This cannot be undone.
            </p>
            <button
              type="button"
              onClick={() => void startDissolve()}
              className="mt-4 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-ssf-danger px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-red-800 active:scale-[0.98]"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Dissolve Unit
            </button>
          </div>
        )}
        {dissolveOpen && unit && (
          <DissolveUnitDialog
            unitName={unit.name}
            busy={dissolving}
            error={dissolveError}
            onCancel={() => setDissolveOpen(false)}
            onConfirm={() => void finishDissolve()}
          />
        )}
      </div>
    </UnitSection>
  );
}
