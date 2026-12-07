export const KERALA_DISTRICTS = [
  'Kannur',
  'Kozhikode',
  'Malappuram',
  'Thrissur',
  'Ernakulam',
  'Palakkad',
  'Kollam',
  'Thiruvananthapuram',
  'Alappuzha',
  'Kottayam',
  'Idukki',
  'Wayanad',
  'Kasaragod',
  'Other',
] as const;

export type KeralaDistrict = (typeof KERALA_DISTRICTS)[number];

export const THEME_COLOURS = [
  { name: 'Emerald', value: '#059669' },
  { name: 'Teal', value: '#0d9488' },
  { name: 'Blue', value: '#2563eb' },
  { name: 'Indigo', value: '#4f46e5' },
  { name: 'Amber', value: '#d97706' },
  { name: 'Rose', value: '#e11d48' },
] as const;

export type UnitStatus = 'pending' | 'approved' | 'rejected' | 'suspended';
export type MemberRole = 'member' | 'admin';
export type MembershipStatus = 'pending' | 'approved' | 'rejected';
export type MemberLevel = 'New Member' | 'Bronze' | 'Silver' | 'Gold';
export type PointSourceType = 'attendance' | 'volunteer' | 'win' | 'lead' | 'manual';

export interface Profile {
  id: string;
  email?: string;
  full_name: string;
  phone?: string | null;
  avatar_url?: string | null;
  is_platform_admin: boolean;
  created_at: string;
}

export interface Unit {
  id: string;
  name: string;
  slug: string;
  description: string;
  district: string;
  division: string;
  logo_url?: string | null;
  theme_colour: string;
  whatsapp_number?: string | null;
  status: UnitStatus;
  rejection_reason?: string | null;
  created_by: string;
  created_at: string;
}

export interface UnitSummary extends Unit {
  member_count: number;
  total_points: number;
  next_program_date: string | null;
  activity_score: number;
}

export interface UnitMember {
  id: string;
  unit_id: string;
  user_id: string;
  role: MemberRole;
  status: MembershipStatus;
  joined_at: string;
  full_name?: string;
  total_points?: number;
  level?: MemberLevel;
}

export interface PublicUnitMember {
  user_id: string;
  first_name: string;
  level: MemberLevel;
  badges: string[];
  joined_at: string;
}

export interface Program {
  id: string;
  unit_id: string;
  title: string;
  description: string;
  category: string;
  date: string;
  start_time: string;
  end_time: string;
  venue: string;
  max_seats: number | null;
  image_url?: string | null;
  photos: string[];
  created_by: string;
  created_at: string;
  rsvp_count?: number;
  user_rsvp_status?: 'going' | 'cancelled' | null;
  user_attended?: boolean;
}

export interface ProgramAttendeePublic {
  user_id: string;
  first_name: string;
  status: 'going' | 'cancelled';
}

export interface Circular {
  id: string;
  unit_id: string;
  title: string;
  body: string;
  category: string;
  attachment_url?: string | null;
  published_at: string;
  created_by: string;
}

export interface UnitUpdate {
  id: string;
  unit_id: string;
  title: string;
  body: string;
  update_type: 'update' | 'photo' | 'result' | 'shoutout';
  image_url?: string | null;
  created_by: string;
  created_at: string;
  pinned_at?: string | null;
}

export interface Attendance {
  id: string;
  program_id: string;
  user_id: string;
  marked_by: string;
  marked_at: string;
}

export interface PointLogEntry {
  id: string;
  unit_id: string;
  user_id: string;
  user_name?: string;
  points: number;
  reason: string;
  source_type: PointSourceType;
  program_id?: string | null;
  awarded_by: string;
  awarded_by_name?: string;
  created_at: string;
}

export interface Badge {
  id: string;
  user_id: string;
  unit_id: string;
  badge_name: string;
  awarded_at: string;
}

export interface LeaderboardEntry {
  rank: number;
  user_id: string;
  display_name: string;
  first_name: string;
  points: number;
  total_points: number;
  level: MemberLevel;
  programs_attended: number;
  badges: string[];
  streak?: number;
}

export interface CheckInCode {
  id: string;
  program_id: string;
  code: string;
  expires_at: string;
  created_by: string;
  created_at: string;
}

export interface CheckInSubmission {
  id: string;
  program_id: string;
  user_id: string;
  user_name?: string;
  code_entered: string;
  status: 'pending' | 'confirmed' | 'rejected';
  submitted_at: string;
  confirmed_by?: string | null;
  confirmed_at?: string | null;
}

export interface RewardItem {
  id: string;
  unit_id: string;
  title: string;
  description: string | null;
  points_cost: number;
  stock: number;
  is_active: boolean;
  image_url?: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export type RedemptionStatus = 'pending' | 'handed_over';

export interface RewardRedemption {
  id: string;
  unit_id: string;
  item_id: string | null;
  user_id: string;
  user_name?: string;
  item_title: string;
  points_cost: number;
  status: RedemptionStatus;
  handed_over_at: string | null;
  handed_over_by: string | null;
  created_at: string;
}

export interface RewardBalance {
  earned: number;
  spent: number;
  spendable: number;
}

export const MAX_REWARD_POINTS = 1_000_000;
export const MAX_REWARD_STOCK = 100_000;

export interface RewardItemInput {
  title: string;
  description: string;
  points_cost: number;
  stock: number;
  is_active: boolean;
  image_url?: string | null;
}

/** On update, `stock` is only sent when the admin changed it (avoids overwriting redemptions). */
export type RewardItemUpdateInput = Omit<RewardItemInput, 'stock'> & { stock?: number };
