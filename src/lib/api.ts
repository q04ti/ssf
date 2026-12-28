import { computeCheckInExpiry, isReservedSlug } from './levels';
import { isSupabaseConfigured, supabase } from './supabase';
import { deleteStoredImage } from './uploads';
import type {
  Attendance,
  Badge,
  CheckInCode,
  CheckInSubmission,
  Circular,
  LeaderboardEntry,
  MemberLevel,
  PointLogEntry,
  PointSourceType,
  Profile,
  Program,
  ProgramAttendeePublic,
  PublicUnitMember,
  RewardBalance,
  RewardItem,
  RewardItemInput,
  RewardItemUpdateInput,
  RewardRedemption,
  Unit,
  UnitMember,
  UnitStatus,
  UnitSummary,
  UnitUpdate,
} from '../types';
import { MAX_REWARD_POINTS, MAX_REWARD_STOCK } from '../types';

function imageColumnMessage(message: string): string {
  return /image_url/.test(message)
    ? 'Images are not enabled yet. Run supabase/migrations/010_image_urls.sql in the Supabase SQL Editor.'
    : message;
}

export interface MyDashboardData {
  memberships: Array<
    UnitMember & {
      unit: Unit;
      total_points: number;
      level: MemberLevel;
      badges: Badge[];
    }
  >;
  createdUnits: Unit[];
  rsvps: Array<{
    rsvp: {
      id: string;
      program_id: string;
      user_id: string;
      status: 'going' | 'cancelled';
      created_at: string;
    };
    program?: Program;
    unit?: Unit;
  }>;
  pointsHistory: Array<PointLogEntry & { unit_name?: string }>;
  attendanceHistory: Array<{
    attendance: Attendance;
    program?: Program;
    unit?: Unit;
  }>;
}

/** Current image_url of a row, or null when unknown. Used to clean up the old B2 object after a change. */
async function readImageUrl(
  client: ReturnType<typeof requireClient>,
  table: 'unit_updates' | 'reward_items',
  id: string
): Promise<string | null> {
  const { data } = await client.from(table).select('image_url').eq('id', id).maybeSingle();
  return (data as { image_url?: string | null } | null)?.image_url ?? null;
}

function requireClient() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to connect.');
  }
  return supabase;
}

async function getCurrentUid(): Promise<string | null> {
  const client = requireClient();
  const { data } = await client.auth.getUser();
  return data.user?.id ?? null;
}

async function assertUserHasNoUnit(
  client: NonNullable<typeof supabase>,
  uid: string,
  excludeUnitId?: string
): Promise<void> {
  let memQuery = client
    .from('unit_members')
    .select('id, status')
    .eq('user_id', uid)
    .in('status', ['pending', 'approved'])
    .limit(1);

  let unitQuery = client
    .from('units')
    .select('id, status')
    .eq('created_by', uid)
    .in('status', ['pending', 'approved', 'suspended'])
    .limit(1);

  if (excludeUnitId) {
    memQuery = memQuery.neq('unit_id', excludeUnitId);
    unitQuery = unitQuery.neq('id', excludeUnitId);
  }

  const [memRes, unitRes] = await Promise.all([memQuery, unitQuery]);

  if ((memRes.data && memRes.data.length > 0) || (unitRes.data && unitRes.data.length > 0)) {
    throw new Error('You already belong to a unit. One person can only be a member or admin of one unit.');
  }
}

const FORMER_MEMBER = 'Former member';

async function fetchProfileNames(
  client: NonNullable<typeof supabase>,
  ids: Array<string | null | undefined>
): Promise<Map<string, string>> {
  const unique = Array.from(new Set(ids.filter((id): id is string => Boolean(id))));
  const names = new Map<string, string>();
  if (unique.length === 0) return names;
  // Preferred: security-definer RPC from migration 005 (unit admins cannot read other
  // profiles directly under RLS). Falls back to a direct select if 005 is not applied.
  const rpc = await client.rpc('get_profile_names_for_admin', { target_ids: unique });
  if (!rpc.error) {
    for (const row of (rpc.data || []) as Array<{ id: string; full_name: string }>) {
      if (row.full_name) names.set(row.id, row.full_name);
    }
    return names;
  }
  const { data, error } = await client.from('profiles').select('id, full_name').in('id', unique);
  if (error) throw new Error(error.message);
  for (const row of (data || []) as Array<{ id: string; full_name: string }>) {
    if (row.full_name) names.set(row.id, row.full_name);
  }
  return names;
}

function validateRewardInput(input: RewardItemUpdateInput): void {
  if (!input.title.trim()) throw new Error('Enter a title for the reward.');
  if (!Number.isInteger(input.points_cost) || input.points_cost <= 0 || input.points_cost > MAX_REWARD_POINTS) {
    throw new Error(`Price must be a whole number from 1 to ${MAX_REWARD_POINTS.toLocaleString()}.`);
  }
  if (
    input.stock !== undefined &&
    (!Number.isInteger(input.stock) || input.stock < 0 || input.stock > MAX_REWARD_STOCK)
  ) {
    throw new Error(`Stock must be a whole number from 0 to ${MAX_REWARD_STOCK.toLocaleString()}.`);
  }
}

function mapRedeemError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('out_of_stock')) return 'Sorry, this reward is out of stock.';
  if (m.includes('insufficient_points')) return 'You do not have enough points for this reward.';
  if (m.includes('inactive')) return 'This reward is no longer available.';
  if (m.includes('not_member')) return 'Only approved members of this unit can redeem rewards.';
  if (m.includes('not_authenticated')) return 'Log in to redeem rewards.';
  if (m.includes('item_not_found')) return 'This reward no longer exists.';
  if (m.includes('redeem_reward') && m.includes('could not find')) {
    return 'Rewards are not set up yet. Ask an admin to run migration 006.';
  }
  return 'Could not redeem this reward. Please try again.';
}

function mapUnitLimitError(err: { code?: string; message: string }, fallback: string): string {
  const msg = err.message.toLowerCase();
  if (msg.includes('units_slug_key')) {
    return 'A unit with this URL slug already exists. Choose another slug.';
  }
  if (
    msg.includes('idx_unit_members_one_active_per_user') ||
    msg.includes('idx_units_one_active_creator') ||
    msg.includes('row-level security')
  ) {
    return 'You already belong to a unit. One person can only be a member or admin of one unit.';
  }
  return err.message || fallback;
}

// get_public_units_summary is requested by the directory, the unit page and getUnitBySlug. One in-flight
// promise plus a short-lived result means at most one request per window. Writes clear it.
const PUBLIC_UNITS_TTL_MS = 30_000;
let publicUnitsCache: { at: number; data: UnitSummary[] } | null = null;
let publicUnitsInflight: Promise<UnitSummary[]> | null = null;
let publicUnitsGen = 0;

function fetchPublicUnitsShared(): Promise<UnitSummary[]> {
  if (publicUnitsCache && Date.now() - publicUnitsCache.at < PUBLIC_UNITS_TTL_MS) {
    return Promise.resolve(publicUnitsCache.data);
  }
  if (publicUnitsInflight) return publicUnitsInflight;
  const gen = publicUnitsGen;
  const p = (async () => {
    const client = requireClient();
    const { data, error } = await client.rpc('get_public_units_summary');
    if (error) throw new Error(error.message);
    const list = (data || []) as UnitSummary[];
    if (gen === publicUnitsGen) publicUnitsCache = { at: Date.now(), data: list };
    return list;
  })().finally(() => {
    if (gen === publicUnitsGen) publicUnitsInflight = null;
  });
  publicUnitsInflight = p;
  return p;
}

// Concurrent leaderboard scopes ('month' and 'all') share one get_unit_streaks call.
const streaksInflight = new Map<string, Promise<Record<string, number>>>();

export const api = {
  isConfigured: isSupabaseConfigured,

  async getCurrentProfile(): Promise<Profile | null> {
    if (!isSupabaseConfigured || !supabase) return null;
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) return null;
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userData.user.id)
      .maybeSingle();
    if (error) return null;
    if (data) return { ...data, email: userData.user.email };

    // Profile row is missing (e.g. OAuth user whose trigger did not run); rebuild it.
    const meta = (userData.user.user_metadata || {}) as { full_name?: string; name?: string; phone?: string };
    const fullName =
      meta.full_name?.trim() || meta.name?.trim() || (userData.user.email || '').split('@')[0] || 'Member';
    const { data: created, error: cErr } = await supabase
      .from('profiles')
      .insert({ id: userData.user.id, full_name: fullName, phone: meta.phone?.trim() || null })
      .select()
      .single();
    if (cErr || !created) return null;
    return { ...created, email: userData.user.email };
  },

  async signIn(email: string, password: string): Promise<Profile> {
    const client = requireClient();
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message);
    const { data: existing, error: pErr } = await client
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .maybeSingle();
    if (pErr) throw new Error(pErr.message);
    if (existing) return { ...existing, email: data.user.email };

    // Profile row is missing (trigger did not run); rebuild it from auth metadata.
    const meta = (data.user.user_metadata || {}) as { full_name?: string; phone?: string };
    const fullName = meta.full_name?.trim() || (data.user.email || '').split('@')[0] || 'Member';
    const { data: created, error: cErr } = await client
      .from('profiles')
      .insert({ id: data.user.id, full_name: fullName, phone: meta.phone?.trim() || null })
      .select()
      .single();
    if (cErr) throw new Error(cErr.message);
    return { ...created, email: data.user.email };
  },

  async signInWithGoogle(next?: string): Promise<void> {
    const client = requireClient();
    const path = next && next.startsWith('/') && !next.startsWith('//') ? next : '/dashboard';
    const { error } = await client.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}${path}` },
    });
    if (error) throw new Error(error.message);
  },

  async signUp(
    email: string,
    password: string,
    fullName: string,
    phone?: string
  ): Promise<{ profile: Profile; needsEmailConfirmation: boolean }> {
    const client = requireClient();
    const { data, error } = await client.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/dashboard`,
        data: { full_name: fullName, phone: phone || '' },
      },
    });
    if (error) throw new Error(error.message);
    if (!data.user) {
      throw new Error('Could not create account. Please try again.');
    }

    const needsEmailConfirmation = !data.session;
    let profileData: Profile | null = null;

    if (data.session) {
      const { data: fetched } = await client
        .from('profiles')
        .select('*')
        .eq('id', data.user.id)
        .maybeSingle();
      if (fetched) {
        profileData = { ...fetched, email: data.user.email };
      }
    }

    return {
      needsEmailConfirmation,
      profile: profileData || {
        id: data.user.id,
        email,
        full_name: fullName,
        phone: phone || null,
        is_platform_admin: false,
        created_at: new Date().toISOString(),
      },
    };
  },

  async resendConfirmationEmail(email: string): Promise<void> {
    const client = requireClient();
    const { error } = await client.auth.resend({
      type: 'signup',
      email,
      options: { emailRedirectTo: `${window.location.origin}/dashboard` },
    });
    if (error) throw new Error(error.message);
  },

  async resetPassword(email: string): Promise<void> {
    const client = requireClient();
    const { error } = await client.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/reset-password`,
    });
    if (error) throw new Error(error.message);
  },

  async updatePassword(newPassword: string): Promise<void> {
    const client = requireClient();
    const { error } = await client.auth.updateUser({ password: newPassword });
    if (error) throw new Error(error.message);
    await client.auth.signOut();
  },

  async signOut(): Promise<void> {
    if (!isSupabaseConfigured || !supabase) return;
    await supabase.auth.signOut();
  },

  // Trending ranking (migration 012). Returns [] when the RPC is missing or fails,
  // so callers silently keep the default order.
  async getTrendingUnits(): Promise<Array<{ unit_id: string; programs_30d: number; points_30d: number }>> {
    if (!isSupabaseConfigured || !supabase) return [];
    try {
      const { data, error } = await supabase.rpc('get_trending_unit_ids');
      if (error || !Array.isArray(data)) return [];
      return data as Array<{ unit_id: string; programs_30d: number; points_30d: number }>;
    } catch {
      return [];
    }
  },

  async getPublicUnits(): Promise<UnitSummary[]> {
    return fetchPublicUnitsShared();
  },

  /** Forget the short-lived get_public_units_summary result so the next call refetches counts. */
  clearPublicUnitsCache() {
    publicUnitsGen += 1;
    publicUnitsCache = null;
    publicUnitsInflight = null;
  },

  /** Total registered users. Returns null if the RPC is missing or fails (migration 014 not applied). */
  async getRegisteredUserCount(): Promise<number | null> {
    const client = requireClient();
    const { data, error } = await client.rpc('get_registered_user_count');
    if (error || data === null || data === undefined) return null;
    const n = Number(data);
    return Number.isFinite(n) ? n : null;
  },

  async getUnitBySlug(slug: string): Promise<UnitSummary | null> {
    const client = requireClient();
    const [{ data: unit, error }, summaries] = await Promise.all([
      client.from('units').select('*').eq('slug', slug).maybeSingle(),
      fetchPublicUnitsShared().catch(() => [] as UnitSummary[]),
    ]);
    if (error || !unit) return null;
    const summary = summaries.find((u: UnitSummary) => u.id === unit.id);
    return (
      summary || {
        ...unit,
        member_count: 0,
        total_points: 0,
        next_program_date: null,
        activity_score: 0,
      }
    );
  },

  async createUnit(input: {
    name: string;
    slug: string;
    description: string;
    district: string;
    division: string;
    theme_colour: string;
    whatsapp_number?: string;
    logo_url?: string | null;
  }): Promise<Unit> {
    const client = requireClient();
    const uid = await getCurrentUid();
    if (!uid) throw new Error('Please log in to create a unit.');

    if (isReservedSlug(input.slug)) {
      throw new Error('This URL slug is reserved. Choose another slug.');
    }
    await assertUserHasNoUnit(client, uid);

    const { data, error } = await client
      .from('units')
      .insert({ ...input, created_by: uid, status: 'approved' })
      .select()
      .single();

    // Fallback for projects where RLS insert still restricts initial status to 'pending'
    if (error && error.message.toLowerCase().includes('row-level security')) {
      const retry = await client
        .from('units')
        .insert({ ...input, created_by: uid, status: 'pending' })
        .select()
        .single();
      if (retry.error) throw new Error(mapUnitLimitError(retry.error, 'Could not create unit.'));
      return retry.data as Unit;
    }

    if (error) throw new Error(mapUnitLimitError(error, 'Could not create unit.'));
    return data as Unit;
  },

  async resubmitRejectedUnit(
    unitId: string,
    patch: Partial<
      Pick<Unit, 'name' | 'description' | 'district' | 'division' | 'theme_colour' | 'whatsapp_number' | 'logo_url'>
    >
  ): Promise<Unit> {
    const client = requireClient();
    const uid = await getCurrentUid();
    if (!uid) throw new Error('Please log in to resubmit your unit.');
    await assertUserHasNoUnit(client, uid, unitId);
    const { data, error } = await client
      .from('units')
      .update({ ...patch, status: 'pending', rejection_reason: null })
      .eq('id', unitId)
      .select()
      .single();
    if (error) throw new Error(mapUnitLimitError(error, 'Could not resubmit unit.'));
    return data as Unit;
  },

  async updateUnitSettings(
    unitId: string,
    patch: Partial<
      Pick<Unit, 'name' | 'description' | 'district' | 'division' | 'theme_colour' | 'whatsapp_number' | 'logo_url'>
    >
  ): Promise<Unit> {
    const client = requireClient();
    const { data, error } = await client.from('units').update(patch).eq('id', unitId).select().single();
    if (error) throw new Error(error.message);
    return data as Unit;
  },

  async getMyUnitsAndRequests() {
    if (!isSupabaseConfigured || !supabase) return { memberships: [], createdUnits: [] };
    const uid = await getCurrentUid();
    if (!uid) return { memberships: [], createdUnits: [] };
    const { data: memberships } = await supabase
      .from('unit_members')
      .select('*, unit:units(*)')
      .eq('user_id', uid);
    const { data: createdUnits } = await supabase.from('units').select('*').eq('created_by', uid);
    return {
      memberships: (memberships || []) as Array<UnitMember & { unit: Unit }>,
      createdUnits: (createdUnits || []) as Unit[],
    };
  },

  async requestJoinUnit(unitId: string): Promise<UnitMember> {
    const client = requireClient();
    const uid = await getCurrentUid();
    if (!uid) throw new Error('Please log in to request membership.');
    const { data: target, error: targetErr } = await client
      .from('units')
      .select('status')
      .eq('id', unitId)
      .maybeSingle();
    if (targetErr) throw new Error(targetErr.message);
    if (!target || target.status !== 'approved') {
      throw new Error('This unit is not accepting join requests.');
    }
    await assertUserHasNoUnit(client, uid);
    // Allow re-applying after a prior rejection by removing the declined row first
    await client
      .from('unit_members')
      .delete()
      .eq('unit_id', unitId)
      .eq('user_id', uid)
      .eq('status', 'rejected');
    const { data, error } = await client
      .from('unit_members')
      .insert({ unit_id: unitId, user_id: uid, role: 'member', status: 'pending' })
      .select()
      .single();
    if (error) throw new Error(mapUnitLimitError(error, 'Could not send join request.'));
    return data as UnitMember;
  },

  async leaveUnit(unitId: string): Promise<void> {
    const client = requireClient();
    const { error } = await client.rpc('leave_unit', { target_unit_id: unitId });
    if (error) throw new Error(error.message);
  },

  async removeUnitMember(unitId: string, memberId: string): Promise<void> {
    const client = requireClient();
    const { error } = await client.rpc('remove_unit_member', {
      target_unit_id: unitId,
      target_member_id: memberId,
    });
    if (error) throw new Error(error.message);
  },

  /** Programs only, with no RSVP fields. Use getProgramRsvpInfo per program when counts are needed. */
  async listProgramsForUnit(unitId: string): Promise<Program[]> {
    const client = requireClient();
    const { data, error } = await client
      .from('programs')
      .select('*')
      .eq('unit_id', unitId)
      .order('date', { ascending: true });
    if (error) throw new Error(error.message);
    return (data || []) as Program[];
  },

  /** With `strict`, a failed RPC throws instead of reading as zero attendees (used where a toggle depends on the result). */
  async getProgramRsvpInfo(
    programId: string,
    strict = false,
  ): Promise<{ rsvp_count: number; user_rsvp_status: 'going' | null }> {
    const client = requireClient();
    const uid = await getCurrentUid();
    const { data: attendees, error } = await client.rpc('get_program_attendees_public', {
      target_program_id: programId,
    });
    if (strict && error) throw new Error(error.message);
    const list = (attendees || []) as ProgramAttendeePublic[];
    const mine = uid ? list.find((a) => a.user_id === uid) : null;
    return { rsvp_count: list.length, user_rsvp_status: mine ? 'going' : null };
  },

  async getProgramsForUnit(unitId: string): Promise<Program[]> {
    const programs = await this.listProgramsForUnit(unitId);
    return Promise.all(
      programs.map(async (p) => ({ ...p, ...(await this.getProgramRsvpInfo(p.id)) })),
    );
  },

  async getProgramById(programId: string, expectedUnitId?: string): Promise<Program | null> {
    const client = requireClient();
    // The program row, the attendee list and the user's attendance do not depend on each other,
    // so they run in parallel. The result is identical to running them one after another.
    const programQuery = (async () => {
      let query = client.from('programs').select('*').eq('id', programId);
      if (expectedUnitId) {
        query = query.eq('unit_id', expectedUnitId);
      }
      return query.maybeSingle();
    })();
    const attendeesQuery = Promise.resolve(
      client.rpc('get_program_attendees_public', { target_program_id: programId }),
    );
    const attendedQuery = (async () => {
      const uid = await getCurrentUid();
      if (!uid) return { uid: null as string | null, attended: false };
      const { data: att } = await client
        .from('attendances')
        .select('id')
        .eq('program_id', programId)
        .eq('user_id', uid)
        .maybeSingle();
      return { uid, attended: Boolean(att) };
    })();
    const [{ data, error }, { data: attendees }, { uid, attended }] = await Promise.all([
      programQuery,
      attendeesQuery,
      attendedQuery,
    ]);
    if (error || !data) return null;
    const list = (attendees || []) as ProgramAttendeePublic[];
    const mine = uid ? list.find((a) => a.user_id === uid) : null;
    return {
      ...(data as Program),
      rsvp_count: list.length,
      user_rsvp_status: mine ? 'going' : null,
      user_attended: attended,
    };
  },

  async getProgramAttendeesPublic(programId: string): Promise<ProgramAttendeePublic[]> {
    const client = requireClient();
    const { data, error } = await client.rpc('get_program_attendees_public', {
      target_program_id: programId,
    });
    if (error) throw new Error(error.message);
    return (data || []) as ProgramAttendeePublic[];
  },

  async toggleRsvp(programId: string): Promise<'going' | 'cancelled'> {
    const client = requireClient();
    const { data, error } = await client.rpc('rsvp_to_program', { target_program_id: programId });
    if (error) throw new Error(error.message);
    return (data as { status: 'going' | 'cancelled' }).status;
  },

  async createProgram(
    unitId: string,
    input: Omit<Program, 'id' | 'unit_id' | 'created_by' | 'created_at' | 'photos'>
  ): Promise<Program> {
    const client = requireClient();
    const uid = await getCurrentUid();
    const { data, error } = await client
      .from('programs')
      .insert({ ...input, unit_id: unitId, created_by: uid })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as Program;
  },

  async updateProgram(
    programId: string,
    patch: Partial<Omit<Program, 'id' | 'unit_id' | 'created_by' | 'created_at'>>
  ): Promise<Program> {
    const client = requireClient();
    const { data, error } = await client.from('programs').update(patch).eq('id', programId).select().single();
    if (error) throw new Error(error.message);
    return data as Program;
  },

  async deleteProgram(programId: string): Promise<void> {
    const client = requireClient();
    const { data: old } = await client.from('programs').select('image_url').eq('id', programId).maybeSingle();
    const { error } = await client.from('programs').delete().eq('id', programId);
    if (error) throw new Error(error.message);
    await deleteStoredImage((old as { image_url?: string | null } | null)?.image_url);
  },

  async getCircularsForUnit(unitId: string): Promise<Circular[]> {
    const client = requireClient();
    const { data, error } = await client
      .from('circulars')
      .select('*')
      .eq('unit_id', unitId)
      .order('published_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data || []) as Circular[];
  },

  async createCircular(
    unitId: string,
    input: { title: string; body: string; category: string; attachment_url?: string | null }
  ): Promise<Circular> {
    const client = requireClient();
    const uid = await getCurrentUid();
    const { data, error } = await client
      .from('circulars')
      .insert({ ...input, unit_id: unitId, created_by: uid })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as Circular;
  },

  async deleteCircular(circularId: string): Promise<void> {
    const client = requireClient();
    const { error } = await client.from('circulars').delete().eq('id', circularId);
    if (error) throw new Error(error.message);
  },

  async getUpdatesForUnit(unitId: string): Promise<UnitUpdate[]> {
    const client = requireClient();
    const { data, error } = await client
      .from('unit_updates')
      .select('*')
      .eq('unit_id', unitId)
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data || []) as UnitUpdate[];
  },

  async createUnitUpdate(
    unitId: string,
    input: { title: string; body: string; update_type: UnitUpdate['update_type']; image_url?: string | null }
  ): Promise<UnitUpdate> {
    const client = requireClient();
    const uid = await getCurrentUid();
    const { data, error } = await client
      .from('unit_updates')
      .insert({ ...input, unit_id: unitId, created_by: uid })
      .select()
      .single();
    if (error) throw new Error(imageColumnMessage(error.message));
    return data as UnitUpdate;
  },

  async updateUnitUpdate(
    updateId: string,
    input: { title: string; body: string; update_type: UnitUpdate['update_type']; image_url?: string | null }
  ): Promise<UnitUpdate> {
    const client = requireClient();
    // image_url: undefined leaves the image alone, null removes it, a string replaces it.
    const oldImage =
      input.image_url !== undefined ? await readImageUrl(client, 'unit_updates', updateId) : null;
    const { data, error } = await client
      .from('unit_updates')
      .update({
        title: input.title,
        body: input.body,
        update_type: input.update_type,
        ...(input.image_url !== undefined ? { image_url: input.image_url } : {}),
      })
      .eq('id', updateId)
      .select()
      .maybeSingle();
    if (error) throw new Error(imageColumnMessage(error.message));
    if (!data) {
      throw new Error('Could not save this update. Run supabase/migrations/007_unit_updates_edit.sql in the Supabase SQL Editor.');
    }
    if (input.image_url !== undefined && oldImage !== input.image_url) await deleteStoredImage(oldImage);
    return data as UnitUpdate;
  },

  async deleteUnitUpdate(updateId: string): Promise<void> {
    const client = requireClient();
    const oldImage = await readImageUrl(client, 'unit_updates', updateId);
    const { error } = await client.from('unit_updates').delete().eq('id', updateId);
    if (error) throw new Error(error.message);
    await deleteStoredImage(oldImage);
  },

  async getLeaderboard(unitId: string, scope: 'month' | 'all'): Promise<LeaderboardEntry[]> {
    const client = requireClient();
    const [{ data, error }, streaks] = await Promise.all([
      client.rpc('get_unit_leaderboard', { target_unit_id: unitId, time_scope: scope }),
      this.getUnitStreaks(unitId),
    ]);
    if (error) throw new Error(error.message);
    return ((data || []) as LeaderboardEntry[]).map((e) => ({ ...e, streak: streaks[e.user_id] ?? 0 }));
  },

  /** Current weekly streaks by user id. Returns {} (no streaks shown) until migration 009 is applied. */
  getUnitStreaks(unitId: string): Promise<Record<string, number>> {
    const existing = streaksInflight.get(unitId);
    if (existing) return existing;
    const p = this.fetchUnitStreaks(unitId).finally(() => streaksInflight.delete(unitId));
    streaksInflight.set(unitId, p);
    return p;
  },

  async fetchUnitStreaks(unitId: string): Promise<Record<string, number>> {
    const client = requireClient();
    const { data, error } = await client.rpc('get_unit_streaks', { target_unit_id: unitId });
    if (error || !Array.isArray(data)) return {};
    const out: Record<string, number> = {};
    for (const row of data as { user_id: string; current_streak: number }[]) {
      out[row.user_id] = row.current_streak;
    }
    return out;
  },

  async getMyStreak(unitId: string): Promise<number | null> {
    const uid = await getCurrentUid();
    if (!uid) return null;
    const streaks = await this.getUnitStreaks(unitId);
    return uid in streaks ? streaks[uid] : null;
  },

  async setUnitUpdatePinned(updateId: string, pinned: boolean): Promise<void> {
    const client = requireClient();
    const { error } = await client.rpc('set_unit_update_pinned', { target_update_id: updateId, pin: pinned });
    if (error) {
      if (/set_unit_update_pinned|schema cache|does not exist|permission denied/i.test(error.message)) {
        throw new Error('Pinning is not available yet. Run supabase/migrations/009_streaks_and_pinned_updates.sql in the Supabase SQL Editor.');
      }
      if (/not_unit_admin/.test(error.message)) throw new Error('Only unit admins can pin updates.');
      throw new Error(error.message);
    }
  },

  async getPublicUnitMembers(unitId: string): Promise<PublicUnitMember[]> {
    const client = requireClient();
    const { data, error } = await client.rpc('get_unit_members_public', { target_unit_id: unitId });
    if (error) throw new Error(error.message);
    return (data || []) as PublicUnitMember[];
  },

  async getUnitMembersAdmin(unitId: string): Promise<UnitMember[]> {
    const client = requireClient();
    const { data, error } = await client.rpc('get_unit_members_admin', { target_unit_id: unitId });
    if (error) throw new Error(error.message);
    return (data || []) as UnitMember[];
  },

  async updateMemberStatusOrRole(
    unitId: string,
    memberId: string,
    patch: Partial<Pick<UnitMember, 'status' | 'role'>>
  ): Promise<void> {
    const client = requireClient();
    const { error } = await client.from('unit_members').update(patch).eq('id', memberId).eq('unit_id', unitId);
    if (error) throw new Error(error.message);
  },

  async getProgramAttendancesAdmin(programId: string): Promise<Attendance[]> {
    const client = requireClient();
    const { data, error } = await client.from('attendances').select('*').eq('program_id', programId);
    if (error) throw new Error(error.message);
    return (data || []) as Attendance[];
  },

  async markAttendance(programId: string, targetUserId: string): Promise<void> {
    const client = requireClient();
    const uid = await getCurrentUid();
    const { error } = await client
      .from('attendances')
      .insert({ program_id: programId, user_id: targetUserId, marked_by: uid });
    if (error) throw new Error(error.message);
  },

  async awardPoints(
    unitId: string,
    input: {
      user_id: string;
      points: number;
      reason: string;
      source_type: PointSourceType;
      program_id?: string | null;
    }
  ): Promise<PointLogEntry> {
    const client = requireClient();
    if (!Number.isFinite(input.points) || input.points <= 0) {
      throw new Error('Points must be a positive number.');
    }
    const uid = await getCurrentUid();
    const { data, error } = await client
      .from('points_log')
      .insert({ ...input, unit_id: unitId, awarded_by: uid })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as PointLogEntry;
  },

  async getUnitPointsLogAdmin(unitId: string): Promise<PointLogEntry[]> {
    const client = requireClient();
    const { data, error } = await client
      .from('points_log')
      .select('*')
      .eq('unit_id', unitId)
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    const rows = (data || []) as PointLogEntry[];
    const names = await fetchProfileNames(
      client,
      rows.flatMap((r) => [r.user_id, r.awarded_by])
    );
    return rows.map((r) => ({
      ...r,
      user_name: names.get(r.user_id) ?? FORMER_MEMBER,
      awarded_by_name: r.awarded_by ? (names.get(r.awarded_by) ?? FORMER_MEMBER) : undefined,
    }));
  },

  async getMyDashboardData(): Promise<MyDashboardData> {
    const client = requireClient();
    const uid = await getCurrentUid();
    if (!uid) throw new Error('Not logged in');
    const [membershipsRes, createdRes, rsvpsRes, ptsRes, attRes, badgesRes] = await Promise.all([
      client.from('unit_members').select('*, unit:units(*)').eq('user_id', uid),
      client.from('units').select('*').eq('created_by', uid),
      client.from('program_rsvps').select('*, program:programs(*, unit:units(*))').eq('user_id', uid).eq('status', 'going'),
      client.from('points_log').select('*, unit:units(name)').eq('user_id', uid).order('created_at', { ascending: false }),
      client.from('attendances').select('*, program:programs(*, unit:units(*))').eq('user_id', uid).order('marked_at', { ascending: false }),
      client.from('badges').select('*').eq('user_id', uid),
    ]);

    const ptsRows = (ptsRes.data || []) as Array<PointLogEntry & { unit?: { name?: string } | null }>;
    const badgeRows = (badgesRes.data || []) as Badge[];
    const memberships = (membershipsRes.data || []).map((m) => {
      const row = m as unknown as UnitMember & { unit: Unit };
      const total_points = ptsRows
        .filter((p) => p.unit_id === row.unit_id)
        .reduce((acc, r) => acc + Number(r.points || 0), 0);
      const level: MemberLevel =
        total_points >= 300
          ? 'Gold'
          : total_points >= 150
            ? 'Silver'
            : total_points >= 50
              ? 'Bronze'
              : 'New Member';
      return {
        ...row,
        total_points,
        level,
        badges: badgeRows.filter((b) => b.unit_id === row.unit_id),
      };
    });

    return {
      memberships,
      createdUnits: (createdRes.data || []) as Unit[],
      rsvps: (rsvpsRes.data || []).map((r) => {
        const row = r as unknown as {
          id: string;
          program_id: string;
          user_id: string;
          status: 'going' | 'cancelled';
          created_at: string;
          program?: Program & { unit?: Unit };
        };
        return {
          rsvp: row,
          program: row.program,
          unit: row.program?.unit,
        };
      }),
      pointsHistory: ptsRows.map((p) => ({
        ...p,
        unit_name: p.unit?.name || 'Unit',
      })),
      attendanceHistory: (attRes.data || []).map((a) => {
        const row = a as unknown as Attendance & { program?: Program & { unit?: Unit } };
        return {
          attendance: row,
          program: row.program,
          unit: row.program?.unit,
        };
      }),
    };
  },

  async generateCheckInCode(program: Program, customExpiresAt: string | null = null): Promise<CheckInCode> {
    const client = requireClient();
    const uid = await getCurrentUid();
    const expires_at = customExpiresAt || computeCheckInExpiry(program);
    // Preferred path: one atomic RPC (migration 011) that replaces the program's code.
    const rpc = await client.rpc('generate_checkin_code', {
      target_program_id: program.id,
      new_expires_at: expires_at,
    });
    if (!rpc.error && rpc.data) return rpc.data as CheckInCode;
    const missing =
      rpc.error &&
      (rpc.error.code === 'PGRST202' ||
        rpc.error.code === '42883' ||
        /could not find the function|does not exist/i.test(rpc.error.message));
    if (rpc.error && !missing) throw new Error(rpc.error.message);
    // Fallback when 011 is not applied yet.
    const code = Math.random().toString(36).substring(2, 8).toUpperCase();
    // Insert the new code first, then remove only codes created before it. Each call
    // deletes strictly older rows, so of two concurrent calls the later one survives
    // and the program always keeps a code.
    const { data, error } = await client
      .from('checkin_codes')
      .insert({ program_id: program.id, code, expires_at, created_by: uid })
      .select()
      .single();
    if (error) throw new Error(error.message);
    const created = data as CheckInCode;
    const { error: cleanupErr } = await client
      .from('checkin_codes')
      .delete()
      .eq('program_id', program.id)
      .lt('created_at', created.created_at);
    if (cleanupErr) throw new Error(cleanupErr.message);
    return created;
  },

  async getActiveCheckInCodeAdmin(programId: string): Promise<CheckInCode | null> {
    const client = requireClient();
    const { data } = await client
      .from('checkin_codes')
      .select('*')
      .eq('program_id', programId)
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    return (data as CheckInCode) || null;
  },

  async submitCheckInCode(programId: string, enteredCode: string): Promise<CheckInSubmission> {
    const client = requireClient();
    const uid = await getCurrentUid();
    const { error } = await client.rpc('submit_checkin_code', {
      target_program_id: programId,
      entered_code: enteredCode,
    });
    if (error) throw new Error(error.message);
    const { data } = await client
      .from('checkin_submissions')
      .select('*')
      .eq('program_id', programId)
      .eq('user_id', uid)
      .single();
    return data as CheckInSubmission;
  },

  async getMyCheckInSubmission(programId: string): Promise<CheckInSubmission | null> {
    const client = requireClient();
    const uid = await getCurrentUid();
    if (!uid) return null;
    const { data } = await client
      .from('checkin_submissions')
      .select('*')
      .eq('program_id', programId)
      .eq('user_id', uid)
      .maybeSingle();
    return (data as CheckInSubmission) || null;
  },

  async getCheckInSubmissionsAdmin(programId: string): Promise<CheckInSubmission[]> {
    const client = requireClient();
    const { data, error } = await client
      .from('checkin_submissions')
      .select('*')
      .eq('program_id', programId)
      .order('submitted_at', { ascending: false });
    if (error) throw new Error(error.message);
    const rows = (data || []) as CheckInSubmission[];
    const names = await fetchProfileNames(
      client,
      rows.map((r) => r.user_id)
    );
    return rows.map((r) => ({ ...r, user_name: names.get(r.user_id) ?? FORMER_MEMBER }));
  },

  async confirmCheckInSubmission(submissionId: string): Promise<void> {
    const client = requireClient();
    const { error } = await client.rpc('confirm_checkin_submission', { submission_id: submissionId });
    if (error) throw new Error(error.message);
  },

  async rejectCheckInSubmission(submissionId: string): Promise<void> {
    const client = requireClient();
    const { error } = await client
      .from('checkin_submissions')
      .update({ status: 'rejected' })
      .eq('id', submissionId);
    if (error) throw new Error(error.message);
  },

  async getAllUnitsPlatformAdmin(): Promise<Unit[]> {
    const client = requireClient();
    const { data, error } = await client
      .from('units')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data || []) as Unit[];
  },

  async updateUnitStatusPlatformAdmin(
    unitId: string,
    status: UnitStatus,
    rejectionReason: string | null = null
  ): Promise<void> {
    const client = requireClient();
    const { error } = await client
      .from('units')
      .update({ status, rejection_reason: status === 'rejected' ? rejectionReason : null })
      .eq('id', unitId);
    if (error) throw new Error(error.message);
  },

  // ---- Rewards ----

  async getRewardItems(unitId: string): Promise<RewardItem[]> {
    const client = requireClient();
    const { data, error } = await client
      .from('reward_items')
      .select('*')
      .eq('unit_id', unitId)
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data || []) as RewardItem[];
  },

  async createRewardItem(unitId: string, input: RewardItemInput): Promise<void> {
    const client = requireClient();
    validateRewardInput(input);
    const uid = await getCurrentUid();
    if (!uid) throw new Error('Not logged in');
    const { error } = await client.from('reward_items').insert({
      unit_id: unitId,
      title: input.title.trim(),
      description: input.description.trim() || null,
      points_cost: input.points_cost,
      stock: input.stock,
      is_active: input.is_active,
      ...(input.image_url ? { image_url: input.image_url } : {}),
      created_by: uid,
    });
    if (error) throw new Error(imageColumnMessage(error.message));
  },

  async updateRewardItem(unitId: string, itemId: string, input: RewardItemUpdateInput): Promise<void> {
    const client = requireClient();
    validateRewardInput(input);
    const oldImage = input.image_url !== undefined ? await readImageUrl(client, 'reward_items', itemId) : null;
    const { error } = await client
      .from('reward_items')
      .update({
        title: input.title.trim(),
        description: input.description.trim() || null,
        points_cost: input.points_cost,
        ...(input.stock !== undefined ? { stock: input.stock } : {}),
        is_active: input.is_active,
        ...(input.image_url !== undefined ? { image_url: input.image_url } : {}),
      })
      .eq('id', itemId)
      .eq('unit_id', unitId);
    if (error) throw new Error(imageColumnMessage(error.message));
    if (input.image_url !== undefined && oldImage !== input.image_url) await deleteStoredImage(oldImage);
  },

  async setRewardItemActive(unitId: string, itemId: string, isActive: boolean): Promise<void> {
    const client = requireClient();
    const { error } = await client
      .from('reward_items')
      .update({ is_active: isActive })
      .eq('id', itemId)
      .eq('unit_id', unitId);
    if (error) throw new Error(error.message);
  },

  async deleteRewardItem(unitId: string, itemId: string): Promise<void> {
    const client = requireClient();
    const oldImage = await readImageUrl(client, 'reward_items', itemId);
    const { error } = await client.from('reward_items').delete().eq('id', itemId).eq('unit_id', unitId);
    if (error) throw new Error(error.message);
    await deleteStoredImage(oldImage);
  },

  async getMyRewardBalance(unitId: string): Promise<RewardBalance> {
    const client = requireClient();
    const { data, error } = await client.rpc('get_my_reward_balance', { target_unit: unitId });
    if (error) throw new Error(error.message);
    const row = (Array.isArray(data) ? data[0] : data) as Partial<RewardBalance> | null | undefined;
    return {
      earned: row?.earned ?? 0,
      spent: row?.spent ?? 0,
      spendable: row?.spendable ?? 0,
    };
  },

  async redeemReward(itemId: string): Promise<RewardRedemption> {
    const client = requireClient();
    const { data, error } = await client.rpc('redeem_reward', { target_item_id: itemId });
    if (error) throw new Error(mapRedeemError(error.message));
    return data as RewardRedemption;
  },

  async getRedemptions(unitId: string): Promise<RewardRedemption[]> {
    const client = requireClient();
    const { data, error } = await client
      .from('reward_redemptions')
      .select('*')
      .eq('unit_id', unitId)
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    const rows = (data || []) as RewardRedemption[];
    const names = await fetchProfileNames(
      client,
      rows.map((r) => r.user_id)
    );
    return rows.map((r) => ({ ...r, user_name: names.get(r.user_id) ?? FORMER_MEMBER }));
  },

  async markRedemptionHandedOver(unitId: string, redemptionId: string): Promise<void> {
    const client = requireClient();
    const { error } = await client
      .from('reward_redemptions')
      .update({ status: 'handed_over' })
      .eq('id', redemptionId)
      .eq('unit_id', unitId);
    if (error) throw new Error(error.message);
  },
};
