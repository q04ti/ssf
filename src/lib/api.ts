import { demoStore } from './demoStore';
import { computeCheckInExpiry } from './levels';
import { isSupabaseConfigured, supabase } from './supabase';
import type {
  Attendance,
  CheckInCode,
  CheckInSubmission,
  Circular,
  LeaderboardEntry,
  PointLogEntry,
  PointSourceType,
  Profile,
  Program,
  ProgramAttendeePublic,
  PublicUnitMember,
  Unit,
  UnitMember,
  UnitStatus,
  UnitSummary,
  UnitUpdate,
} from '../types';

async function getCurrentUid(): Promise<string | null> {
  if (!isSupabaseConfigured || !supabase) {
    return demoStore.getSessionUserId();
  }
  const { data } = await supabase.auth.getUser();
  return data.user?.id ?? null;
}

export const api = {
  isDemoMode: !isSupabaseConfigured,

  async getCurrentProfile(): Promise<Profile | null> {
    if (!isSupabaseConfigured || !supabase) {
      return demoStore.getCurrentProfile();
    }
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) return null;
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userData.user.id)
      .single();
    if (error || !data) return null;
    return { ...data, email: userData.user.email };
  },

  async signIn(email: string, password: string): Promise<Profile> {
    if (!isSupabaseConfigured || !supabase) {
      return demoStore.signIn(email, password);
    }
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message);
    const { data: profile, error: pErr } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .single();
    if (pErr) throw new Error(pErr.message);
    return { ...profile, email: data.user.email };
  },

  async signUp(email: string, password: string, fullName: string, phone?: string): Promise<Profile> {
    if (!isSupabaseConfigured || !supabase) {
      return demoStore.signUp(email, password, fullName, phone);
    }
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName, phone: phone || '' } },
    });
    if (error) throw new Error(error.message);
    if (!data.user) throw new Error('Signup succeeded; check your email to confirm.');
    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .single();
    return (
      profile || {
        id: data.user.id,
        email,
        full_name: fullName,
        phone: phone || null,
        is_platform_admin: false,
        created_at: new Date().toISOString(),
      }
    );
  },

  async resetPassword(email: string): Promise<void> {
    if (!isSupabaseConfigured || !supabase) {
      return;
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/login`,
    });
    if (error) throw new Error(error.message);
  },

  async signOut(): Promise<void> {
    if (!isSupabaseConfigured || !supabase) {
      demoStore.signOut();
      return;
    }
    await supabase.auth.signOut();
  },

  async uploadAsset(file: File, folder: string): Promise<string> {
    if (!isSupabaseConfigured || !supabase) {
      return await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Failed to read file'));
        reader.readAsDataURL(file);
      });
    }
    const ext = file.name.split('.').pop() || 'bin';
    const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await supabase.storage.from('unit-assets').upload(path, file, { upsert: true });
    if (error) throw new Error(error.message);
    const { data } = supabase.storage.from('unit-assets').getPublicUrl(path);
    return data.publicUrl;
  },

  async getPublicUnits(): Promise<UnitSummary[]> {
    if (!isSupabaseConfigured || !supabase) {
      return demoStore.getPublicUnits();
    }
    const { data, error } = await supabase.rpc('get_public_units_summary');
    if (error) throw new Error(error.message);
    return (data || []) as UnitSummary[];
  },

  async getUnitBySlug(slug: string): Promise<UnitSummary | null> {
    const uid = await getCurrentUid();
    if (!isSupabaseConfigured || !supabase) {
      return demoStore.getUnitBySlug(slug, uid);
    }
    const { data: unit, error } = await supabase.from('units').select('*').eq('slug', slug).maybeSingle();
    if (error || !unit) return null;
    const { data: summaries } = await supabase.rpc('get_public_units_summary');
    const summary = (summaries || []).find((u: UnitSummary) => u.id === unit.id);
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
    const uid = await getCurrentUid();
    if (!uid) throw new Error('Please log in to create a unit.');
    if (!isSupabaseConfigured || !supabase) {
      return demoStore.createUnit(input, uid);
    }
    const { data, error } = await supabase
      .from('units')
      .insert({ ...input, created_by: uid, status: 'pending' })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as Unit;
  },

  async resubmitRejectedUnit(
    unitId: string,
    patch: Partial<Pick<Unit, 'name' | 'description' | 'district' | 'division' | 'theme_colour' | 'whatsapp_number' | 'logo_url'>>
  ): Promise<Unit> {
    const uid = await getCurrentUid();
    if (!isSupabaseConfigured || !supabase) {
      return demoStore.resubmitRejectedUnit(unitId, patch, uid);
    }
    const { data, error } = await supabase
      .from('units')
      .update({ ...patch, status: 'pending', rejection_reason: null })
      .eq('id', unitId)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as Unit;
  },

  async updateUnitSettings(
    unitId: string,
    patch: Partial<Pick<Unit, 'name' | 'description' | 'district' | 'division' | 'theme_colour' | 'whatsapp_number' | 'logo_url'>>
  ): Promise<Unit> {
    const uid = await getCurrentUid();
    if (!isSupabaseConfigured || !supabase) {
      return demoStore.updateUnitSettings(unitId, patch, uid);
    }
    const { data, error } = await supabase.from('units').update(patch).eq('id', unitId).select().single();
    if (error) throw new Error(error.message);
    return data as Unit;
  },

  async getMyUnitsAndRequests() {
    const uid = await getCurrentUid();
    if (!uid) return { memberships: [], createdUnits: [] };
    if (!isSupabaseConfigured || !supabase) {
      return demoStore.getMyUnitsAndRequests(uid);
    }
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
    const uid = await getCurrentUid();
    if (!uid) throw new Error('Please log in to request membership.');
    if (!isSupabaseConfigured || !supabase) {
      return demoStore.requestJoinUnit(unitId, uid);
    }
    const { data, error } = await supabase
      .from('unit_members')
      .insert({ unit_id: unitId, user_id: uid, role: 'member', status: 'pending' })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as UnitMember;
  },

  async getProgramsForUnit(unitId: string): Promise<Program[]> {
    const uid = await getCurrentUid();
    if (!isSupabaseConfigured || !supabase) {
      return demoStore.getProgramsForUnit(unitId, uid);
    }
    const { data, error } = await supabase
      .from('programs')
      .select('*')
      .eq('unit_id', unitId)
      .order('date', { ascending: true });
    if (error) throw new Error(error.message);
    const programs = (data || []) as Program[];
    const enriched = await Promise.all(
      programs.map(async (p) => {
        const { data: attendees } = await supabase!.rpc('get_program_attendees_public', {
          target_program_id: p.id,
        });
        const list = (attendees || []) as ProgramAttendeePublic[];
        const mine = uid ? list.find((a) => a.user_id === uid) : null;
        return {
          ...p,
          rsvp_count: list.length,
          user_rsvp_status: mine ? ('going' as const) : null,
        };
      })
    );
    return enriched;
  },

  async getProgramById(programId: string): Promise<Program | null> {
    const uid = await getCurrentUid();
    if (!isSupabaseConfigured || !supabase) {
      return demoStore.getProgramById(programId, uid);
    }
    const { data, error } = await supabase.from('programs').select('*').eq('id', programId).maybeSingle();
    if (error || !data) return null;
    const { data: attendees } = await supabase.rpc('get_program_attendees_public', {
      target_program_id: programId,
    });
    const list = (attendees || []) as ProgramAttendeePublic[];
    const mine = uid ? list.find((a) => a.user_id === uid) : null;
    let attended = false;
    if (uid) {
      const { data: att } = await supabase
        .from('attendances')
        .select('id')
        .eq('program_id', programId)
        .eq('user_id', uid)
        .maybeSingle();
      attended = Boolean(att);
    }
    return {
      ...(data as Program),
      rsvp_count: list.length,
      user_rsvp_status: mine ? 'going' : null,
      user_attended: attended,
    };
  },

  async getProgramAttendeesPublic(programId: string): Promise<ProgramAttendeePublic[]> {
    if (!isSupabaseConfigured || !supabase) {
      return demoStore.getProgramAttendeesPublic(programId);
    }
    const { data, error } = await supabase.rpc('get_program_attendees_public', {
      target_program_id: programId,
    });
    if (error) throw new Error(error.message);
    return (data || []) as ProgramAttendeePublic[];
  },

  async toggleRsvp(programId: string): Promise<'going' | 'cancelled'> {
    const uid = await getCurrentUid();
    if (!isSupabaseConfigured || !supabase) {
      return demoStore.toggleRsvp(programId, uid);
    }
    const { data, error } = await supabase.rpc('rsvp_to_program', { target_program_id: programId });
    if (error) throw new Error(error.message);
    return (data as { status: 'going' | 'cancelled' }).status;
  },

  async createProgram(
    unitId: string,
    input: Omit<Program, 'id' | 'unit_id' | 'created_by' | 'created_at' | 'photos'>
  ): Promise<Program> {
    const uid = await getCurrentUid();
    if (!isSupabaseConfigured || !supabase) {
      return demoStore.createProgram(unitId, input, uid);
    }
    const { data, error } = await supabase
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
    const uid = await getCurrentUid();
    if (!isSupabaseConfigured || !supabase) {
      return demoStore.updateProgram(programId, patch, uid);
    }
    const { data, error } = await supabase.from('programs').update(patch).eq('id', programId).select().single();
    if (error) throw new Error(error.message);
    return data as Program;
  },

  async deleteProgram(programId: string): Promise<void> {
    const uid = await getCurrentUid();
    if (!isSupabaseConfigured || !supabase) {
      demoStore.deleteProgram(programId, uid);
      return;
    }
    const { error } = await supabase.from('programs').delete().eq('id', programId);
    if (error) throw new Error(error.message);
  },

  async getCircularsForUnit(unitId: string): Promise<Circular[]> {
    if (!isSupabaseConfigured || !supabase) {
      return demoStore.getCircularsForUnit(unitId);
    }
    const { data, error } = await supabase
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
    const uid = await getCurrentUid();
    if (!isSupabaseConfigured || !supabase) {
      return demoStore.createCircular(unitId, input, uid);
    }
    const { data, error } = await supabase
      .from('circulars')
      .insert({ ...input, unit_id: unitId, created_by: uid })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as Circular;
  },

  async deleteCircular(circularId: string): Promise<void> {
    const uid = await getCurrentUid();
    if (!isSupabaseConfigured || !supabase) {
      demoStore.deleteCircular(circularId, uid);
      return;
    }
    const { error } = await supabase.from('circulars').delete().eq('id', circularId);
    if (error) throw new Error(error.message);
  },

  async getUpdatesForUnit(unitId: string): Promise<UnitUpdate[]> {
    if (!isSupabaseConfigured || !supabase) {
      return demoStore.getUpdatesForUnit(unitId);
    }
    const { data, error } = await supabase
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
    const uid = await getCurrentUid();
    if (!isSupabaseConfigured || !supabase) {
      return demoStore.createUnitUpdate(unitId, input, uid);
    }
    const { data, error } = await supabase
      .from('unit_updates')
      .insert({ ...input, unit_id: unitId, created_by: uid })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as UnitUpdate;
  },

  async getLeaderboard(unitId: string, scope: 'month' | 'all'): Promise<LeaderboardEntry[]> {
    if (!isSupabaseConfigured || !supabase) {
      return demoStore.getLeaderboard(unitId, scope);
    }
    const { data, error } = await supabase.rpc('get_unit_leaderboard', {
      target_unit_id: unitId,
      time_scope: scope,
    });
    if (error) throw new Error(error.message);
    return (data || []) as LeaderboardEntry[];
  },

  async getPublicUnitMembers(unitId: string): Promise<PublicUnitMember[]> {
    if (!isSupabaseConfigured || !supabase) {
      return demoStore.getPublicUnitMembers(unitId);
    }
    const { data, error } = await supabase.rpc('get_unit_members_public', { target_unit_id: unitId });
    if (error) throw new Error(error.message);
    return (data || []) as PublicUnitMember[];
  },

  async getUnitMembersAdmin(unitId: string): Promise<UnitMember[]> {
    const uid = await getCurrentUid();
    if (!isSupabaseConfigured || !supabase) {
      return demoStore.getUnitMembersAdmin(unitId, uid);
    }
    const { data, error } = await supabase.rpc('get_unit_members_admin', { target_unit_id: unitId });
    if (error) throw new Error(error.message);
    return (data || []) as UnitMember[];
  },

  async updateMemberStatusOrRole(
    unitId: string,
    memberId: string,
    patch: Partial<Pick<UnitMember, 'status' | 'role'>>
  ): Promise<void> {
    const uid = await getCurrentUid();
    if (!isSupabaseConfigured || !supabase) {
      demoStore.updateMemberStatusOrRole(unitId, memberId, patch, uid);
      return;
    }
    const { error } = await supabase.from('unit_members').update(patch).eq('id', memberId).eq('unit_id', unitId);
    if (error) throw new Error(error.message);
  },

  async getProgramAttendancesAdmin(programId: string): Promise<Attendance[]> {
    const uid = await getCurrentUid();
    if (!isSupabaseConfigured || !supabase) {
      return demoStore.getProgramAttendancesAdmin(programId, uid);
    }
    const { data, error } = await supabase.from('attendances').select('*').eq('program_id', programId);
    if (error) throw new Error(error.message);
    return (data || []) as Attendance[];
  },

  async markAttendance(programId: string, targetUserId: string): Promise<void> {
    const uid = await getCurrentUid();
    if (!isSupabaseConfigured || !supabase) {
      demoStore.markAttendance(programId, targetUserId, uid);
      return;
    }
    const { error } = await supabase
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
    const uid = await getCurrentUid();
    if (!isSupabaseConfigured || !supabase) {
      return demoStore.awardPoints(unitId, input, uid);
    }
    const { data, error } = await supabase
      .from('points_log')
      .insert({ ...input, unit_id: unitId, awarded_by: uid })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as PointLogEntry;
  },

  async getUnitPointsLogAdmin(unitId: string): Promise<PointLogEntry[]> {
    const uid = await getCurrentUid();
    if (!isSupabaseConfigured || !supabase) {
      return demoStore.getUnitPointsLogAdmin(unitId, uid);
    }
    const { data, error } = await supabase
      .from('points_log')
      .select('*')
      .eq('unit_id', unitId)
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data || []) as PointLogEntry[];
  },

  async getMyDashboardData(): Promise<ReturnType<typeof demoStore.getMyDashboardData>> {
    const uid = await getCurrentUid();
    if (!isSupabaseConfigured || !supabase) {
      return demoStore.getMyDashboardData(uid);
    }
    if (!uid) throw new Error('Not logged in');
    const [membershipsRes, createdRes, rsvpsRes, ptsRes, attRes, badgesRes] = await Promise.all([
      supabase.from('unit_members').select('*, unit:units(*)').eq('user_id', uid),
      supabase.from('units').select('*').eq('created_by', uid),
      supabase.from('program_rsvps').select('*, program:programs(*, unit:units(*))').eq('user_id', uid).eq('status', 'going'),
      supabase.from('points_log').select('*, unit:units(name)').eq('user_id', uid).order('created_at', { ascending: false }),
      supabase.from('attendances').select('*, program:programs(*, unit:units(*))').eq('user_id', uid).order('marked_at', { ascending: false }),
      supabase.from('badges').select('*').eq('user_id', uid),
    ]);

    const ptsRows = (ptsRes.data || []) as Array<PointLogEntry & { unit?: { name?: string } | null }>;
    const badgeRows = (badgesRes.data || []) as Array<{ id: string; user_id: string; unit_id: string; badge_name: string; awarded_at: string }>;
    const memberships = (membershipsRes.data || []).map((m) => {
      const row = m as unknown as UnitMember & { unit: Unit };
      const total_points = ptsRows
        .filter((p) => p.unit_id === row.unit_id)
        .reduce((acc, r) => acc + Number(r.points || 0), 0);
      const level =
        total_points >= 300
          ? ('Gold' as const)
          : total_points >= 150
            ? ('Silver' as const)
            : total_points >= 50
              ? ('Bronze' as const)
              : ('New Member' as const);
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
        const row = r as unknown as { id: string; program_id: string; user_id: string; status: 'going' | 'cancelled'; created_at: string; program?: Program & { unit?: Unit } };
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
    const uid = await getCurrentUid();
    if (!isSupabaseConfigured || !supabase) {
      return demoStore.generateCheckInCode(program.id, customExpiresAt, uid);
    }
    const code = Math.random().toString(36).substring(2, 8).toUpperCase();
    const expires_at = customExpiresAt || computeCheckInExpiry(program);
    await supabase.from('checkin_codes').delete().eq('program_id', program.id);
    const { data, error } = await supabase
      .from('checkin_codes')
      .insert({ program_id: program.id, code, expires_at, created_by: uid })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as CheckInCode;
  },

  async getActiveCheckInCodeAdmin(programId: string): Promise<CheckInCode | null> {
    const uid = await getCurrentUid();
    if (!isSupabaseConfigured || !supabase) {
      return demoStore.getActiveCheckInCodeAdmin(programId, uid);
    }
    const { data } = await supabase
      .from('checkin_codes')
      .select('*')
      .eq('program_id', programId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    return (data as CheckInCode) || null;
  },

  async submitCheckInCode(programId: string, enteredCode: string): Promise<CheckInSubmission> {
    const uid = await getCurrentUid();
    if (!isSupabaseConfigured || !supabase) {
      return demoStore.submitCheckInCode(programId, enteredCode, uid);
    }
    const { error } = await supabase.rpc('submit_checkin_code', {
      target_program_id: programId,
      entered_code: enteredCode,
    });
    if (error) throw new Error(error.message);
    const { data } = await supabase
      .from('checkin_submissions')
      .select('*')
      .eq('program_id', programId)
      .eq('user_id', uid)
      .single();
    return data as CheckInSubmission;
  },

  async getMyCheckInSubmission(programId: string): Promise<CheckInSubmission | null> {
    const uid = await getCurrentUid();
    if (!uid) return null;
    if (!isSupabaseConfigured || !supabase) {
      return demoStore.getMyCheckInSubmission(programId, uid);
    }
    const { data } = await supabase
      .from('checkin_submissions')
      .select('*')
      .eq('program_id', programId)
      .eq('user_id', uid)
      .maybeSingle();
    return (data as CheckInSubmission) || null;
  },

  async getCheckInSubmissionsAdmin(programId: string): Promise<CheckInSubmission[]> {
    const uid = await getCurrentUid();
    if (!isSupabaseConfigured || !supabase) {
      return demoStore.getCheckInSubmissionsAdmin(programId, uid);
    }
    const { data, error } = await supabase
      .from('checkin_submissions')
      .select('*')
      .eq('program_id', programId)
      .order('submitted_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data || []) as CheckInSubmission[];
  },

  async confirmCheckInSubmission(submissionId: string): Promise<void> {
    const uid = await getCurrentUid();
    if (!isSupabaseConfigured || !supabase) {
      demoStore.confirmCheckInSubmission(submissionId, uid);
      return;
    }
    const { error } = await supabase.rpc('confirm_checkin_submission', { submission_id: submissionId });
    if (error) throw new Error(error.message);
  },

  async rejectCheckInSubmission(submissionId: string): Promise<void> {
    const uid = await getCurrentUid();
    if (!isSupabaseConfigured || !supabase) {
      demoStore.rejectCheckInSubmission(submissionId, uid);
      return;
    }
    const { error } = await supabase
      .from('checkin_submissions')
      .update({ status: 'rejected' })
      .eq('id', submissionId);
    if (error) throw new Error(error.message);
  },

  async getAllUnitsPlatformAdmin(): Promise<Unit[]> {
    const uid = await getCurrentUid();
    if (!isSupabaseConfigured || !supabase) {
      return demoStore.getAllUnitsPlatformAdmin(uid);
    }
    const { data, error } = await supabase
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
    const uid = await getCurrentUid();
    if (!isSupabaseConfigured || !supabase) {
      demoStore.updateUnitStatusPlatformAdmin(unitId, status, rejectionReason, uid);
      return;
    }
    const { error } = await supabase
      .from('units')
      .update({ status, rejection_reason: status === 'rejected' ? rejectionReason : null })
      .eq('id', unitId);
    if (error) throw new Error(error.message);
  },
};
