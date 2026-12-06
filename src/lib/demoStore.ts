import type {
  Attendance,
  Badge,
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
import { calculateLevel, computeCheckInExpiry, getPriorityReservedSeats } from './levels';

const STORAGE_KEY = 'ssf_unit_hub_demo_db_v1';
const SESSION_KEY = 'ssf_unit_hub_demo_session_v1';

export interface DemoUser extends Profile {
  email: string;
  password: string;
}

interface ProgramRsvpRow {
  id: string;
  program_id: string;
  user_id: string;
  status: 'going' | 'cancelled';
  created_at: string;
}

interface DemoDb {
  users: DemoUser[];
  units: Unit[];
  unit_members: UnitMember[];
  programs: Program[];
  program_rsvps: ProgramRsvpRow[];
  circulars: Circular[];
  unit_updates: UnitUpdate[];
  attendances: Attendance[];
  points_log: PointLogEntry[];
  badges: Badge[];
  checkin_codes: CheckInCode[];
  checkin_submissions: CheckInSubmission[];
}

function isoDaysOffset(days: number, time = '10:00:00Z'): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}T${time}`;
}

function dateDaysOffset(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function createSeedDb(): DemoDb {
  const platformAdminId = '11111111-1111-1111-1111-111111111100';
  const unitAdminId = '11111111-1111-1111-1111-111111111101';
  const m1 = '11111111-1111-1111-1111-111111111102';
  const m2 = '11111111-1111-1111-1111-111111111103';
  const m3 = '11111111-1111-1111-1111-111111111104';
  const m4 = '11111111-1111-1111-1111-111111111105';
  const m5 = '11111111-1111-1111-1111-111111111106';
  const m6 = '11111111-1111-1111-1111-111111111107';
  const m7 = '11111111-1111-1111-1111-111111111108';
  const m8 = '11111111-1111-1111-1111-111111111109';
  const unitId = '22222222-2222-2222-2222-222222222201';

  const past1 = '33333333-3333-3333-3333-333333333301';
  const past2 = '33333333-3333-3333-3333-333333333302';
  const up1 = '33333333-3333-3333-3333-333333333303';
  const up2 = '33333333-3333-3333-3333-333333333304';
  const up3 = '33333333-3333-3333-3333-333333333305';

  const users: DemoUser[] = [
    {
      id: platformAdminId,
      email: 'platform@ssfhub.demo',
      password: 'DemoPass123!',
      full_name: 'Platform Owner',
      phone: '+91 98000 00000',
      avatar_url: null,
      is_platform_admin: true,
      created_at: isoDaysOffset(-60),
    },
    {
      id: unitAdminId,
      email: 'admin@karimbam.demo',
      password: 'DemoPass123!',
      full_name: 'Muhammed Rashid',
      phone: '+91 98765 43210',
      avatar_url: null,
      is_platform_admin: false,
      created_at: isoDaysOffset(-50),
    },
    {
      id: m1,
      email: 'fahad@karimbam.demo',
      password: 'DemoPass123!',
      full_name: 'Fahad Rahman',
      phone: '+91 98470 11101',
      avatar_url: null,
      is_platform_admin: false,
      created_at: isoDaysOffset(-45),
    },
    {
      id: m2,
      email: 'anas@karimbam.demo',
      password: 'DemoPass123!',
      full_name: 'Anas K',
      phone: '+91 98470 11102',
      avatar_url: null,
      is_platform_admin: false,
      created_at: isoDaysOffset(-44),
    },
    {
      id: m3,
      email: 'salman@karimbam.demo',
      password: 'DemoPass123!',
      full_name: 'Salman Faris',
      phone: '+91 98470 11103',
      avatar_url: null,
      is_platform_admin: false,
      created_at: isoDaysOffset(-40),
    },
    {
      id: m4,
      email: 'nihal@karimbam.demo',
      password: 'DemoPass123!',
      full_name: 'Nihal P',
      phone: '+91 98470 11104',
      avatar_url: null,
      is_platform_admin: false,
      created_at: isoDaysOffset(-38),
    },
    {
      id: m5,
      email: 'shabeer@karimbam.demo',
      password: 'DemoPass123!',
      full_name: 'Shabeer Ali',
      phone: '+91 98470 11105',
      avatar_url: null,
      is_platform_admin: false,
      created_at: isoDaysOffset(-35),
    },
    {
      id: m6,
      email: 'irfan@karimbam.demo',
      password: 'DemoPass123!',
      full_name: 'Irfan Habeeb',
      phone: '+91 98470 11106',
      avatar_url: null,
      is_platform_admin: false,
      created_at: isoDaysOffset(-30),
    },
    {
      id: m7,
      email: 'adnan@karimbam.demo',
      password: 'DemoPass123!',
      full_name: 'Adnan Siddique',
      phone: '+91 98470 11107',
      avatar_url: null,
      is_platform_admin: false,
      created_at: isoDaysOffset(-25),
    },
    {
      id: m8,
      email: 'junaid@karimbam.demo',
      password: 'DemoPass123!',
      full_name: 'Junaid MK',
      phone: '+91 98470 11108',
      avatar_url: null,
      is_platform_admin: false,
      created_at: isoDaysOffset(-20),
    },
  ];

  const units: Unit[] = [
    {
      id: unitId,
      name: 'Karimbam Unit',
      slug: 'karimbam-unit',
      description:
        'Official unit hub for SSF Karimbam Unit under Taliparamba Division. Join weekly study circles, reading clubs, community drives, and Sahityotsav prep sessions.',
      district: 'Kannur',
      division: 'Taliparamba',
      logo_url: null,
      theme_colour: '#059669',
      whatsapp_number: '919876543210',
      status: 'approved',
      rejection_reason: null,
      created_by: unitAdminId,
      created_at: isoDaysOffset(-50),
    },
  ];

  const unit_members: UnitMember[] = [
    { id: 'um-0', unit_id: unitId, user_id: unitAdminId, role: 'admin', status: 'approved', joined_at: isoDaysOffset(-50) },
    { id: 'um-1', unit_id: unitId, user_id: m1, role: 'member', status: 'approved', joined_at: isoDaysOffset(-45) },
    { id: 'um-2', unit_id: unitId, user_id: m2, role: 'member', status: 'approved', joined_at: isoDaysOffset(-44) },
    { id: 'um-3', unit_id: unitId, user_id: m3, role: 'member', status: 'approved', joined_at: isoDaysOffset(-40) },
    { id: 'um-4', unit_id: unitId, user_id: m4, role: 'member', status: 'approved', joined_at: isoDaysOffset(-38) },
    { id: 'um-5', unit_id: unitId, user_id: m5, role: 'member', status: 'approved', joined_at: isoDaysOffset(-35) },
    { id: 'um-6', unit_id: unitId, user_id: m6, role: 'member', status: 'approved', joined_at: isoDaysOffset(-30) },
    { id: 'um-7', unit_id: unitId, user_id: m7, role: 'member', status: 'approved', joined_at: isoDaysOffset(-25) },
    { id: 'um-8', unit_id: unitId, user_id: m8, role: 'member', status: 'approved', joined_at: isoDaysOffset(-20) },
  ];

  const programs: Program[] = [
    {
      id: past1,
      unit_id: unitId,
      title: 'Unit Sahityotsav Prep & Debate Workshop',
      description: 'Hands-on training session for unit students preparing for speech, essay, and quiz events.',
      category: 'Literary',
      date: dateDaysOffset(-14),
      start_time: '16:00',
      end_time: '18:30',
      venue: 'Karimbam Sunni Centre Hall',
      max_seats: 40,
      image_url: 'https://images.unsplash.com/photo-1523580494863-6f3031224c94?auto=format&fit=crop&w=900&q=80',
      photos: [
        'https://images.unsplash.com/photo-1523580494863-6f3031224c94?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1517486808906-6ca8b3f04846?auto=format&fit=crop&w=900&q=80',
      ],
      created_by: unitAdminId,
      created_at: isoDaysOffset(-20),
    },
    {
      id: past2,
      unit_id: unitId,
      title: 'Weekend Campus Clean-Up & Tree Planting',
      description: 'Morning community service drive around Karimbam Junction and Madrasa premises.',
      category: 'Service',
      date: dateDaysOffset(-6),
      start_time: '07:30',
      end_time: '10:00',
      venue: 'Karimbam Junction',
      max_seats: null,
      image_url: 'https://images.unsplash.com/photo-1559027615-cd4628902d4a?auto=format&fit=crop&w=900&q=80',
      photos: [
        'https://images.unsplash.com/photo-1559027615-cd4628902d4a?auto=format&fit=crop&w=900&q=80',
      ],
      created_by: unitAdminId,
      created_at: isoDaysOffset(-12),
    },
    {
      id: up1,
      unit_id: unitId,
      title: 'Friday Evening Study Circle: Youth & Ethics',
      description:
        'Interactive 45-minute reading circle and Q&A led by senior unit volunteers. Light refreshments provided.',
      category: 'Study Circle',
      date: dateDaysOffset(2),
      start_time: '19:15',
      end_time: '20:30',
      venue: 'Karimbam Unit Library Room',
      max_seats: 25,
      image_url: 'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&w=900&q=80',
      photos: [],
      created_by: unitAdminId,
      created_at: isoDaysOffset(-3),
    },
    {
      id: up2,
      unit_id: unitId,
      title: 'Exam Readiness & Career Guidance Meet',
      description:
        'Practical tips for Plus Two and Degree students on time management, scholarship portals, and study planning.',
      category: 'Career',
      date: dateDaysOffset(7),
      start_time: '15:30',
      end_time: '17:30',
      venue: 'Darul Huda Auditorium, Karimbam',
      max_seats: 60,
      image_url: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=900&q=80',
      photos: [],
      created_by: unitAdminId,
      created_at: isoDaysOffset(-2),
    },
    {
      id: up3,
      unit_id: unitId,
      title: 'Monthly Book Review & Quiz Night',
      description: 'Fast-paced team quiz and 10-minute book summary pitches. Open to all unit members!',
      category: 'Quiz & Reading',
      date: dateDaysOffset(14),
      start_time: '18:30',
      end_time: '20:00',
      venue: 'Karimbam Sunni Centre Hall',
      max_seats: 30,
      image_url: 'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=900&q=80',
      photos: [],
      created_by: unitAdminId,
      created_at: isoDaysOffset(-1),
    },
  ];

  const program_rsvps: ProgramRsvpRow[] = [
    { id: 'r1', program_id: up1, user_id: m1, status: 'going', created_at: isoDaysOffset(-2) },
    { id: 'r2', program_id: up1, user_id: m2, status: 'going', created_at: isoDaysOffset(-2) },
    { id: 'r3', program_id: up1, user_id: m3, status: 'going', created_at: isoDaysOffset(-1) },
    { id: 'r4', program_id: up1, user_id: m4, status: 'going', created_at: isoDaysOffset(-1) },
    { id: 'r5', program_id: up2, user_id: m1, status: 'going', created_at: isoDaysOffset(-1) },
    { id: 'r6', program_id: up2, user_id: m5, status: 'going', created_at: isoDaysOffset(-1) },
    { id: 'r7', program_id: past1, user_id: m1, status: 'going', created_at: isoDaysOffset(-16) },
    { id: 'r8', program_id: past1, user_id: m2, status: 'going', created_at: isoDaysOffset(-16) },
    { id: 'r9', program_id: past2, user_id: m1, status: 'going', created_at: isoDaysOffset(-8) },
  ];

  const circulars: Circular[] = [
    {
      id: '44444444-4444-4444-4444-444444444401',
      unit_id: unitId,
      title: 'New Unit Committee & Monthly Program Calendar Released',
      body: 'Assalamu Alaikum! Following the student council meeting, the new Karimbam Unit committee has launched this hub so every member can track upcoming programs, RSVP in one tap, and never miss a circular.',
      category: 'Committee Notice',
      attachment_url: null,
      published_at: isoDaysOffset(-10),
      created_by: unitAdminId,
    },
    {
      id: '44444444-4444-4444-4444-444444444402',
      unit_id: unitId,
      title: 'Call for Volunteers: Exam Guidance & Book Bank Drive',
      body: 'We are collecting gently used textbooks for Plus One, Plus Two, and Degree students. Volunteers who help organise the stall earn +20 points and the Volunteer Star badge.',
      category: 'Volunteer Call',
      attachment_url: null,
      published_at: isoDaysOffset(-4),
      created_by: unitAdminId,
    },
    {
      id: '44444444-4444-4444-4444-444444444403',
      unit_id: unitId,
      title: 'Venue Check-In Code Rule for Attendance Points',
      body: 'To keep points fair, attendance is confirmed only by unit committee members or via the venue check-in code displayed during the session. Remember to tap "I\'m Coming" before attending for +5 bonus points!',
      category: 'Guideline',
      attachment_url: null,
      published_at: isoDaysOffset(-1),
      created_by: unitAdminId,
    },
  ];

  const unit_updates: UnitUpdate[] = [
    {
      id: '55555555-5555-5555-5555-555555555501',
      unit_id: unitId,
      title: 'Shoutout: Fahad Rahman reaches Gold Level!',
      body: 'Congratulations to Fahad Rahman for crossing 300 points and unlocking Priority Seat access and the Gold Certificate.',
      update_type: 'shoutout',
      image_url: null,
      created_by: unitAdminId,
      created_at: isoDaysOffset(-2),
    },
  ];

  const attendances: Attendance[] = [
    { id: 'a1', program_id: past1, user_id: m1, marked_by: unitAdminId, marked_at: isoDaysOffset(-14) },
    { id: 'a2', program_id: past1, user_id: m2, marked_by: unitAdminId, marked_at: isoDaysOffset(-14) },
    { id: 'a3', program_id: past1, user_id: m3, marked_by: unitAdminId, marked_at: isoDaysOffset(-14) },
    { id: 'a4', program_id: past1, user_id: m4, marked_by: unitAdminId, marked_at: isoDaysOffset(-14) },
    { id: 'a5', program_id: past2, user_id: m1, marked_by: unitAdminId, marked_at: isoDaysOffset(-6) },
    { id: 'a6', program_id: past2, user_id: m2, marked_by: unitAdminId, marked_at: isoDaysOffset(-6) },
    { id: 'a7', program_id: past2, user_id: m5, marked_by: unitAdminId, marked_at: isoDaysOffset(-6) },
    { id: 'a8', program_id: past2, user_id: m6, marked_by: unitAdminId, marked_at: isoDaysOffset(-6) },
  ];

  const points_log: PointLogEntry[] = [
    { id: 'pl-1', unit_id: unitId, user_id: m1, points: 10, reason: 'Attended program: Unit Sahityotsav Prep & Debate Workshop', source_type: 'attendance', program_id: past1, awarded_by: unitAdminId, created_at: isoDaysOffset(-14) },
    { id: 'pl-2', unit_id: unitId, user_id: m1, points: 5, reason: 'RSVP + Attendance bonus: Unit Sahityotsav Prep & Debate Workshop', source_type: 'attendance', program_id: past1, awarded_by: unitAdminId, created_at: isoDaysOffset(-14) },
    { id: 'pl-3', unit_id: unitId, user_id: m1, points: 30, reason: 'Led Sahityotsav Prep Workshop', source_type: 'lead', program_id: past1, awarded_by: unitAdminId, created_at: isoDaysOffset(-13) },
    { id: 'pl-4', unit_id: unitId, user_id: m1, points: 10, reason: 'Attended program: Weekend Campus Clean-Up & Tree Planting', source_type: 'attendance', program_id: past2, awarded_by: unitAdminId, created_at: isoDaysOffset(-6) },
    { id: 'pl-5', unit_id: unitId, user_id: m1, points: 5, reason: 'RSVP + Attendance bonus: Weekend Campus Clean-Up & Tree Planting', source_type: 'attendance', program_id: past2, awarded_by: unitAdminId, created_at: isoDaysOffset(-6) },
    { id: 'pl-6', unit_id: unitId, user_id: m1, points: 20, reason: 'Volunteered at Clean-Up Drive', source_type: 'volunteer', program_id: past2, awarded_by: unitAdminId, created_at: isoDaysOffset(-5) },
    { id: 'pl-7', unit_id: unitId, user_id: m1, points: 250, reason: 'Consistent Term Participation & Mentoring', source_type: 'manual', program_id: null, awarded_by: unitAdminId, created_at: isoDaysOffset(-3) },

    { id: 'pl-8', unit_id: unitId, user_id: m2, points: 10, reason: 'Attended program: Unit Sahityotsav Prep & Debate Workshop', source_type: 'attendance', program_id: past1, awarded_by: unitAdminId, created_at: isoDaysOffset(-14) },
    { id: 'pl-9', unit_id: unitId, user_id: m2, points: 5, reason: 'RSVP + Attendance bonus: Unit Sahityotsav Prep & Debate Workshop', source_type: 'attendance', program_id: past1, awarded_by: unitAdminId, created_at: isoDaysOffset(-14) },
    { id: 'pl-10', unit_id: unitId, user_id: m2, points: 30, reason: 'Won Unit Essay Competition', source_type: 'win', program_id: past1, awarded_by: unitAdminId, created_at: isoDaysOffset(-13) },
    { id: 'pl-11', unit_id: unitId, user_id: m2, points: 10, reason: 'Attended program: Weekend Campus Clean-Up & Tree Planting', source_type: 'attendance', program_id: past2, awarded_by: unitAdminId, created_at: isoDaysOffset(-6) },
    { id: 'pl-12', unit_id: unitId, user_id: m2, points: 20, reason: 'Volunteered for Library Setup', source_type: 'volunteer', program_id: null, awarded_by: unitAdminId, created_at: isoDaysOffset(-4) },
    { id: 'pl-13', unit_id: unitId, user_id: m2, points: 110, reason: 'Monthly Study Circle Series Completion', source_type: 'manual', program_id: null, awarded_by: unitAdminId, created_at: isoDaysOffset(-2) },

    { id: 'pl-14', unit_id: unitId, user_id: m3, points: 10, reason: 'Attended program: Unit Sahityotsav Prep & Debate Workshop', source_type: 'attendance', program_id: past1, awarded_by: unitAdminId, created_at: isoDaysOffset(-14) },
    { id: 'pl-15', unit_id: unitId, user_id: m3, points: 20, reason: 'Volunteered at Registration Desk', source_type: 'volunteer', program_id: past1, awarded_by: unitAdminId, created_at: isoDaysOffset(-13) },
    { id: 'pl-16', unit_id: unitId, user_id: m3, points: 60, reason: 'Active Quiz Team Lead', source_type: 'lead', program_id: null, awarded_by: unitAdminId, created_at: isoDaysOffset(-3) },

    { id: 'pl-17', unit_id: unitId, user_id: m4, points: 10, reason: 'Attended program: Unit Sahityotsav Prep & Debate Workshop', source_type: 'attendance', program_id: past1, awarded_by: unitAdminId, created_at: isoDaysOffset(-14) },
    { id: 'pl-18', unit_id: unitId, user_id: m4, points: 20, reason: 'Poster & WhatsApp Invite Design', source_type: 'volunteer', program_id: null, awarded_by: unitAdminId, created_at: isoDaysOffset(-4) },
    { id: 'pl-19', unit_id: unitId, user_id: m4, points: 30, reason: 'Book Bank Coordination', source_type: 'lead', program_id: null, awarded_by: unitAdminId, created_at: isoDaysOffset(-2) },

    { id: 'pl-20', unit_id: unitId, user_id: m5, points: 10, reason: 'Attended program: Weekend Campus Clean-Up & Tree Planting', source_type: 'attendance', program_id: past2, awarded_by: unitAdminId, created_at: isoDaysOffset(-6) },
    { id: 'pl-21', unit_id: unitId, user_id: m5, points: 20, reason: 'Equipment & Sound Arrangement', source_type: 'volunteer', program_id: past2, awarded_by: unitAdminId, created_at: isoDaysOffset(-5) },

    { id: 'pl-22', unit_id: unitId, user_id: m6, points: 10, reason: 'Attended program: Weekend Campus Clean-Up & Tree Planting', source_type: 'attendance', program_id: past2, awarded_by: unitAdminId, created_at: isoDaysOffset(-6) },
    { id: 'pl-23', unit_id: unitId, user_id: m6, points: 15, reason: 'Active Participation Bonus', source_type: 'manual', program_id: null, awarded_by: unitAdminId, created_at: isoDaysOffset(-5) },

    { id: 'pl-24', unit_id: unitId, user_id: m7, points: 20, reason: 'Helped distribute notices', source_type: 'volunteer', program_id: null, awarded_by: unitAdminId, created_at: isoDaysOffset(-2) },
  ];

  const badges: Badge[] = [
    { id: 'b1', user_id: m1, unit_id: unitId, badge_name: 'First Program', awarded_at: isoDaysOffset(-14) },
    { id: 'b2', user_id: m1, unit_id: unitId, badge_name: 'Organiser', awarded_at: isoDaysOffset(-13) },
    { id: 'b3', user_id: m1, unit_id: unitId, badge_name: 'Volunteer Star', awarded_at: isoDaysOffset(-5) },
    { id: 'b4', user_id: m2, unit_id: unitId, badge_name: 'First Program', awarded_at: isoDaysOffset(-14) },
    { id: 'b5', user_id: m2, unit_id: unitId, badge_name: 'Volunteer Star', awarded_at: isoDaysOffset(-4) },
    { id: 'b6', user_id: m3, unit_id: unitId, badge_name: 'First Program', awarded_at: isoDaysOffset(-14) },
    { id: 'b7', user_id: m3, unit_id: unitId, badge_name: 'Volunteer Star', awarded_at: isoDaysOffset(-13) },
    { id: 'b8', user_id: m3, unit_id: unitId, badge_name: 'Organiser', awarded_at: isoDaysOffset(-3) },
    { id: 'b9', user_id: m4, unit_id: unitId, badge_name: 'First Program', awarded_at: isoDaysOffset(-14) },
    { id: 'b10', user_id: m4, unit_id: unitId, badge_name: 'Volunteer Star', awarded_at: isoDaysOffset(-4) },
    { id: 'b11', user_id: m4, unit_id: unitId, badge_name: 'Organiser', awarded_at: isoDaysOffset(-2) },
    { id: 'b12', user_id: m5, unit_id: unitId, badge_name: 'First Program', awarded_at: isoDaysOffset(-6) },
    { id: 'b13', user_id: m5, unit_id: unitId, badge_name: 'Volunteer Star', awarded_at: isoDaysOffset(-5) },
    { id: 'b14', user_id: m6, unit_id: unitId, badge_name: 'First Program', awarded_at: isoDaysOffset(-6) },
    { id: 'b15', user_id: m7, unit_id: unitId, badge_name: 'Volunteer Star', awarded_at: isoDaysOffset(-2) },
  ];

  return {
    users,
    units,
    unit_members,
    programs,
    program_rsvps,
    circulars,
    unit_updates,
    attendances,
    points_log,
    badges,
    checkin_codes: [],
    checkin_submissions: [],
  };
}

function loadDb(): DemoDb {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as DemoDb;
  } catch {
    // ignore corrupted storage
  }
  const seed = createSeedDb();
  saveDb(seed);
  return seed;
}

function saveDb(db: DemoDb): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

function newId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function isSameMonth(isoStr: string): boolean {
  const d = new Date(isoStr);
  const now = new Date();
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
}

function requireAuth(userId: string | null): string {
  if (!userId) throw new Error('Please log in to perform this action.');
  return userId;
}

function isUnitAdminInDb(db: DemoDb, unitId: string, userId: string | null): boolean {
  if (!userId) return false;
  return db.unit_members.some(
    (m) => m.unit_id === unitId && m.user_id === userId && m.role === 'admin' && m.status === 'approved'
  );
}

function requireUnitAdminInDb(db: DemoDb, unitId: string, userId: string | null): string {
  const uid = requireAuth(userId);
  if (!isUnitAdminInDb(db, unitId, uid)) {
    throw new Error('Unauthorized: only an approved Unit Admin of this unit can perform this action.');
  }
  return uid;
}

function requirePlatformAdminInDb(db: DemoDb, userId: string | null): string {
  const uid = requireAuth(userId);
  const user = db.users.find((u) => u.id === uid);
  if (!user?.is_platform_admin) {
    throw new Error('Unauthorized: Platform Admin access required.');
  }
  return uid;
}

function awardBadgeIfMissing(db: DemoDb, userId: string, unitId: string, badgeName: string): void {
  const exists = db.badges.some(
    (b) => b.user_id === userId && b.unit_id === unitId && b.badge_name === badgeName
  );
  if (!exists) {
    db.badges.push({
      id: newId('badge'),
      user_id: userId,
      unit_id: unitId,
      badge_name: badgeName,
      awarded_at: new Date().toISOString(),
    });
  }
}

export const demoStore = {
  getSessionUserId(): string | null {
    return localStorage.getItem(SESSION_KEY);
  },

  setSessionUserId(userId: string | null): void {
    if (userId) localStorage.setItem(SESSION_KEY, userId);
    else localStorage.removeItem(SESSION_KEY);
  },

  getCurrentProfile(): Profile | null {
    const uid = this.getSessionUserId();
    if (!uid) return null;
    const db = loadDb();
    const u = db.users.find((x) => x.id === uid);
    if (!u) return null;
    const { password: _p, ...profile } = u;
    return profile;
  },

  signIn(email: string, password: string): Profile {
    const db = loadDb();
    const user = db.users.find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password
    );
    if (!user) throw new Error('Invalid email or password.');
    this.setSessionUserId(user.id);
    const { password: _p, ...profile } = user;
    return profile;
  },

  signUp(email: string, password: string, fullName: string, phone?: string): Profile {
    const db = loadDb();
    const exists = db.users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (exists) throw new Error('An account with this email already exists.');
    const user: DemoUser = {
      id: newId('user'),
      email: email.trim().toLowerCase(),
      password,
      full_name: fullName.trim(),
      phone: phone?.trim() || null,
      avatar_url: null,
      is_platform_admin: false,
      created_at: new Date().toISOString(),
    };
    db.users.push(user);
    saveDb(db);
    this.setSessionUserId(user.id);
    const { password: _p, ...profile } = user;
    return profile;
  },

  signOut(): void {
    this.setSessionUserId(null);
  },

  getPublicUnits(): UnitSummary[] {
    const db = loadDb();
    const today = dateDaysOffset(0);
    return db.units
      .filter((u) => u.status === 'approved')
      .map((u) => {
        const memberCount = db.unit_members.filter(
          (m) => m.unit_id === u.id && m.status === 'approved'
        ).length;
        const unitPts = db.points_log.filter((p) => p.unit_id === u.id);
        const totalPoints = unitPts.reduce((acc, r) => acc + r.points, 0);
        const activityScore = unitPts
          .filter((r) => isSameMonth(r.created_at))
          .reduce((acc, r) => acc + r.points, 0);
        const upcomingDates = db.programs
          .filter((p) => p.unit_id === u.id && p.date >= today)
          .map((p) => p.date)
          .sort();
        return {
          ...u,
          member_count: memberCount,
          total_points: totalPoints,
          next_program_date: upcomingDates[0] ?? null,
          activity_score: activityScore,
        };
      })
      .sort((a, b) => b.activity_score - a.activity_score || b.member_count - a.member_count);
  },

  getUnitBySlug(slug: string, currentUserId: string | null): UnitSummary | null {
    const db = loadDb();
    const unit = db.units.find((u) => u.slug === slug);
    if (!unit) return null;
    const isAllowed =
      unit.status === 'approved' ||
      unit.created_by === currentUserId ||
      isUnitAdminInDb(db, unit.id, currentUserId) ||
      db.users.find((u) => u.id === currentUserId)?.is_platform_admin;
    if (!isAllowed) return null;

    const today = dateDaysOffset(0);
    const memberCount = db.unit_members.filter(
      (m) => m.unit_id === unit.id && m.status === 'approved'
    ).length;
    const unitPts = db.points_log.filter((p) => p.unit_id === unit.id);
    const totalPoints = unitPts.reduce((acc, r) => acc + r.points, 0);
    const activityScore = unitPts
      .filter((r) => isSameMonth(r.created_at))
      .reduce((acc, r) => acc + r.points, 0);
    const upcomingDates = db.programs
      .filter((p) => p.unit_id === unit.id && p.date >= today)
      .map((p) => p.date)
      .sort();
    return {
      ...unit,
      member_count: memberCount,
      total_points: totalPoints,
      next_program_date: upcomingDates[0] ?? null,
      activity_score: activityScore,
    };
  },

  createUnit(
    input: {
      name: string;
      slug: string;
      description: string;
      district: string;
      division: string;
      theme_colour: string;
      whatsapp_number?: string;
      logo_url?: string | null;
    },
    currentUserId: string | null
  ): Unit {
    const uid = requireAuth(currentUserId);
    const db = loadDb();
    if (db.units.some((u) => u.slug === input.slug)) {
      throw new Error('This unit URL slug is already taken. Please choose another.');
    }
    const unit: Unit = {
      id: newId('unit'),
      name: input.name.trim(),
      slug: input.slug.trim().toLowerCase(),
      description: input.description.trim(),
      district: input.district,
      division: input.division.trim(),
      logo_url: input.logo_url || null,
      theme_colour: input.theme_colour,
      whatsapp_number: input.whatsapp_number?.trim() || null,
      status: 'pending',
      rejection_reason: null,
      created_by: uid,
      created_at: new Date().toISOString(),
    };
    db.units.push(unit);
    saveDb(db);
    return unit;
  },

  resubmitRejectedUnit(
    unitId: string,
    patch: Partial<Pick<Unit, 'name' | 'description' | 'district' | 'division' | 'theme_colour' | 'whatsapp_number' | 'logo_url'>>,
    currentUserId: string | null
  ): Unit {
    const uid = requireAuth(currentUserId);
    const db = loadDb();
    const unit = db.units.find((u) => u.id === unitId);
    if (!unit) throw new Error('Unit not found');
    if (unit.created_by !== uid) throw new Error('Only the unit creator can resubmit.');
    Object.assign(unit, patch, { status: 'pending', rejection_reason: null });
    saveDb(db);
    return unit;
  },

  updateUnitSettings(
    unitId: string,
    patch: Partial<Pick<Unit, 'name' | 'description' | 'district' | 'division' | 'theme_colour' | 'whatsapp_number' | 'logo_url'>>,
    currentUserId: string | null
  ): Unit {
    const db = loadDb();
    requireUnitAdminInDb(db, unitId, currentUserId);
    const unit = db.units.find((u) => u.id === unitId);
    if (!unit) throw new Error('Unit not found');
    Object.assign(unit, patch);
    saveDb(db);
    return unit;
  },

  getMyUnitsAndRequests(currentUserId: string | null): {
    memberships: Array<UnitMember & { unit: Unit }>;
    createdUnits: Unit[];
  } {
    const uid = requireAuth(currentUserId);
    const db = loadDb();
    const memberships = db.unit_members
      .filter((m) => m.user_id === uid)
      .map((m) => ({
        ...m,
        unit: db.units.find((u) => u.id === m.unit_id)!,
      }))
      .filter((x) => Boolean(x.unit));
    const createdUnits = db.units.filter((u) => u.created_by === uid);
    return { memberships, createdUnits };
  },

  requestJoinUnit(unitId: string, currentUserId: string | null): UnitMember {
    const uid = requireAuth(currentUserId);
    const db = loadDb();
    const existing = db.unit_members.find((m) => m.unit_id === unitId && m.user_id === uid);
    if (existing) return existing;
    const row: UnitMember = {
      id: newId('um'),
      unit_id: unitId,
      user_id: uid,
      role: 'member',
      status: 'pending',
      joined_at: new Date().toISOString(),
    };
    db.unit_members.push(row);
    saveDb(db);
    return row;
  },

  getProgramsForUnit(unitId: string, currentUserId: string | null): Program[] {
    const db = loadDb();
    return db.programs
      .filter((p) => p.unit_id === unitId)
      .map((p) => {
        const rsvps = db.program_rsvps.filter((r) => r.program_id === p.id && r.status === 'going');
        const myRsvp = currentUserId
          ? db.program_rsvps.find((r) => r.program_id === p.id && r.user_id === currentUserId)
          : null;
        const attended = currentUserId
          ? db.attendances.some((a) => a.program_id === p.id && a.user_id === currentUserId)
          : false;
        return {
          ...p,
          rsvp_count: rsvps.length,
          user_rsvp_status: myRsvp?.status ?? null,
          user_attended: attended,
        };
      })
      .sort((a, b) => a.date.localeCompare(b.date));
  },

  getProgramById(programId: string, currentUserId: string | null): Program | null {
    const db = loadDb();
    const p = db.programs.find((x) => x.id === programId);
    if (!p) return null;
    const rsvps = db.program_rsvps.filter((r) => r.program_id === p.id && r.status === 'going');
    const myRsvp = currentUserId
      ? db.program_rsvps.find((r) => r.program_id === p.id && r.user_id === currentUserId)
      : null;
    const attended = currentUserId
      ? db.attendances.some((a) => a.program_id === p.id && a.user_id === currentUserId)
      : false;
    return {
      ...p,
      rsvp_count: rsvps.length,
      user_rsvp_status: myRsvp?.status ?? null,
      user_attended: attended,
    };
  },

  getProgramAttendeesPublic(programId: string): ProgramAttendeePublic[] {
    const db = loadDb();
    return db.program_rsvps
      .filter((r) => r.program_id === programId && r.status === 'going')
      .map((r) => {
        const u = db.users.find((x) => x.id === r.user_id);
        const firstName = (u?.full_name || 'Member').split(' ')[0];
        return {
          user_id: r.user_id,
          first_name: firstName,
          status: r.status,
        };
      });
  },

  toggleRsvp(programId: string, currentUserId: string | null): 'going' | 'cancelled' {
    const uid = requireAuth(currentUserId);
    const db = loadDb();
    const prog = db.programs.find((p) => p.id === programId);
    if (!prog) throw new Error('Program not found');

    const existing = db.program_rsvps.find((r) => r.program_id === programId && r.user_id === uid);
    if (existing && existing.status === 'going') {
      existing.status = 'cancelled';
      saveDb(db);
      return 'cancelled';
    }

    if (prog.max_seats !== null) {
      const goingCount = db.program_rsvps.filter(
        (r) => r.program_id === programId && r.status === 'going'
      ).length;
      if (goingCount >= prog.max_seats) {
        throw new Error('This program has reached full capacity.');
      }
      const userPts = db.points_log
        .filter((pl) => pl.unit_id === prog.unit_id && pl.user_id === uid)
        .reduce((acc, r) => acc + r.points, 0);
      const isGold = userPts >= 300;
      const reserved = getPriorityReservedSeats(prog.max_seats);
      if (!isGold && goingCount >= prog.max_seats - reserved) {
        throw new Error('Remaining priority seats are reserved for Gold members.');
      }
    }

    if (existing) {
      existing.status = 'going';
      existing.created_at = new Date().toISOString();
    } else {
      db.program_rsvps.push({
        id: newId('rsvp'),
        program_id: programId,
        user_id: uid,
        status: 'going',
        created_at: new Date().toISOString(),
      });
    }
    saveDb(db);
    return 'going';
  },

  createProgram(
    unitId: string,
    input: Omit<Program, 'id' | 'unit_id' | 'created_by' | 'created_at' | 'photos'>,
    currentUserId: string | null
  ): Program {
    const db = loadDb();
    const uid = requireUnitAdminInDb(db, unitId, currentUserId);
    const prog: Program = {
      id: newId('prog'),
      unit_id: unitId,
      title: input.title.trim(),
      description: input.description.trim(),
      category: input.category,
      date: input.date,
      start_time: input.start_time,
      end_time: input.end_time,
      venue: input.venue.trim(),
      max_seats: input.max_seats ?? null,
      image_url: input.image_url || null,
      photos: [],
      created_by: uid,
      created_at: new Date().toISOString(),
    };
    db.programs.push(prog);
    saveDb(db);
    return prog;
  },

  updateProgram(
    programId: string,
    patch: Partial<Omit<Program, 'id' | 'unit_id' | 'created_by' | 'created_at'>>,
    currentUserId: string | null
  ): Program {
    const db = loadDb();
    const prog = db.programs.find((p) => p.id === programId);
    if (!prog) throw new Error('Program not found');
    requireUnitAdminInDb(db, prog.unit_id, currentUserId);
    Object.assign(prog, patch);
    saveDb(db);
    return prog;
  },

  deleteProgram(programId: string, currentUserId: string | null): void {
    const db = loadDb();
    const prog = db.programs.find((p) => p.id === programId);
    if (!prog) return;
    requireUnitAdminInDb(db, prog.unit_id, currentUserId);
    db.programs = db.programs.filter((p) => p.id !== programId);
    saveDb(db);
  },

  getCircularsForUnit(unitId: string): Circular[] {
    const db = loadDb();
    return db.circulars
      .filter((c) => c.unit_id === unitId)
      .sort((a, b) => b.published_at.localeCompare(a.published_at));
  },

  createCircular(
    unitId: string,
    input: { title: string; body: string; category: string; attachment_url?: string | null },
    currentUserId: string | null
  ): Circular {
    const db = loadDb();
    const uid = requireUnitAdminInDb(db, unitId, currentUserId);
    const row: Circular = {
      id: newId('circ'),
      unit_id: unitId,
      title: input.title.trim(),
      body: input.body.trim(),
      category: input.category,
      attachment_url: input.attachment_url || null,
      published_at: new Date().toISOString(),
      created_by: uid,
    };
    db.circulars.push(row);
    saveDb(db);
    return row;
  },

  deleteCircular(circularId: string, currentUserId: string | null): void {
    const db = loadDb();
    const circ = db.circulars.find((c) => c.id === circularId);
    if (!circ) return;
    requireUnitAdminInDb(db, circ.unit_id, currentUserId);
    db.circulars = db.circulars.filter((c) => c.id !== circularId);
    saveDb(db);
  },

  getUpdatesForUnit(unitId: string): UnitUpdate[] {
    const db = loadDb();
    return db.unit_updates
      .filter((u) => u.unit_id === unitId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  },

  createUnitUpdate(
    unitId: string,
    input: { title: string; body: string; update_type: UnitUpdate['update_type']; image_url?: string | null },
    currentUserId: string | null
  ): UnitUpdate {
    const db = loadDb();
    const uid = requireUnitAdminInDb(db, unitId, currentUserId);
    const row: UnitUpdate = {
      id: newId('upd'),
      unit_id: unitId,
      title: input.title.trim(),
      body: input.body.trim(),
      update_type: input.update_type,
      image_url: input.image_url || null,
      created_by: uid,
      created_at: new Date().toISOString(),
    };
    db.unit_updates.push(row);
    saveDb(db);
    return row;
  },

  getLeaderboard(unitId: string, scope: 'month' | 'all'): LeaderboardEntry[] {
    const db = loadDb();
    const approvedMembers = db.unit_members.filter(
      (m) => m.unit_id === unitId && m.status === 'approved'
    );
    const entries = approvedMembers.map((m) => {
      const user = db.users.find((u) => u.id === m.user_id);
      const memberLogs = db.points_log.filter((pl) => pl.unit_id === unitId && pl.user_id === m.user_id);
      const totalPts = memberLogs.reduce((acc, r) => acc + r.points, 0);
      const scopedPts =
        scope === 'month'
          ? memberLogs.filter((r) => isSameMonth(r.created_at)).reduce((acc, r) => acc + r.points, 0)
          : totalPts;
      const attended = db.attendances.filter((a) => {
        const prog = db.programs.find((p) => p.id === a.program_id);
        return prog?.unit_id === unitId && a.user_id === m.user_id;
      }).length;
      const memberBadges = db.badges
        .filter((b) => b.unit_id === unitId && b.user_id === m.user_id)
        .map((b) => b.badge_name);
      const fullName = user?.full_name || 'Member';
      return {
        rank: 0,
        user_id: m.user_id,
        display_name: fullName,
        first_name: fullName.split(' ')[0],
        points: scopedPts,
        total_points: totalPts,
        level: calculateLevel(totalPts),
        programs_attended: attended,
        badges: memberBadges,
      };
    });

    entries.sort(
      (a, b) =>
        b.points - a.points ||
        b.total_points - a.total_points ||
        a.display_name.localeCompare(b.display_name)
    );
    return entries.map((e, idx) => ({ ...e, rank: idx + 1 }));
  },

  getPublicUnitMembers(unitId: string): PublicUnitMember[] {
    const db = loadDb();
    return db.unit_members
      .filter((m) => m.unit_id === unitId && m.status === 'approved')
      .map((m) => {
        const user = db.users.find((u) => u.id === m.user_id);
        const totalPts = db.points_log
          .filter((pl) => pl.unit_id === unitId && pl.user_id === m.user_id)
          .reduce((acc, r) => acc + r.points, 0);
        const memberBadges = db.badges
          .filter((b) => b.unit_id === unitId && b.user_id === m.user_id)
          .map((b) => b.badge_name);
        return {
          user_id: m.user_id,
          first_name: (user?.full_name || 'Member').split(' ')[0],
          level: calculateLevel(totalPts),
          badges: memberBadges,
          joined_at: m.joined_at,
        };
      });
  },

  getUnitMembersAdmin(unitId: string, currentUserId: string | null): UnitMember[] {
    const db = loadDb();
    requireUnitAdminInDb(db, unitId, currentUserId);
    return db.unit_members
      .filter((m) => m.unit_id === unitId)
      .map((m) => {
        const user = db.users.find((u) => u.id === m.user_id);
        const totalPts = db.points_log
          .filter((pl) => pl.unit_id === unitId && pl.user_id === m.user_id)
          .reduce((acc, r) => acc + r.points, 0);
        return {
          ...m,
          full_name: user?.full_name || 'Member',
          total_points: totalPts,
          level: calculateLevel(totalPts),
        };
      })
      .sort((a, b) => a.status.localeCompare(b.status) || b.joined_at.localeCompare(a.joined_at));
  },

  updateMemberStatusOrRole(
    unitId: string,
    memberId: string,
    patch: Partial<Pick<UnitMember, 'status' | 'role'>>,
    currentUserId: string | null
  ): void {
    const db = loadDb();
    requireUnitAdminInDb(db, unitId, currentUserId);
    const member = db.unit_members.find((m) => m.id === memberId && m.unit_id === unitId);
    if (!member) throw new Error('Membership record not found in this unit.');
    Object.assign(member, patch);
    saveDb(db);
  },

  getProgramAttendancesAdmin(programId: string, currentUserId: string | null): Attendance[] {
    const db = loadDb();
    const prog = db.programs.find((p) => p.id === programId);
    if (!prog) throw new Error('Program not found');
    requireUnitAdminInDb(db, prog.unit_id, currentUserId);
    return db.attendances.filter((a) => a.program_id === programId);
  },

  markAttendance(programId: string, targetUserId: string, currentUserId: string | null): void {
    const db = loadDb();
    const prog = db.programs.find((p) => p.id === programId);
    if (!prog) throw new Error('Program not found');
    const adminId = requireUnitAdminInDb(db, prog.unit_id, currentUserId);

    if (db.attendances.some((a) => a.program_id === programId && a.user_id === targetUserId)) {
      return;
    }

    db.attendances.push({
      id: newId('att'),
      program_id: programId,
      user_id: targetUserId,
      marked_by: adminId,
      marked_at: new Date().toISOString(),
    });

    // Ensure unit membership exists
    if (!db.unit_members.some((m) => m.unit_id === prog.unit_id && m.user_id === targetUserId)) {
      db.unit_members.push({
        id: newId('um'),
        unit_id: prog.unit_id,
        user_id: targetUserId,
        role: 'member',
        status: 'approved',
        joined_at: new Date().toISOString(),
      });
    }

    const now = new Date().toISOString();
    db.points_log.push({
      id: newId('pl'),
      unit_id: prog.unit_id,
      user_id: targetUserId,
      points: 10,
      reason: `Attended program: ${prog.title}`,
      source_type: 'attendance',
      program_id: prog.id,
      awarded_by: adminId,
      created_at: now,
    });

    const hasRsvp = db.program_rsvps.some(
      (r) => r.program_id === programId && r.user_id === targetUserId && r.status === 'going'
    );
    if (hasRsvp) {
      db.points_log.push({
        id: newId('pl'),
        unit_id: prog.unit_id,
        user_id: targetUserId,
        points: 5,
        reason: `RSVP + Attendance bonus: ${prog.title}`,
        source_type: 'attendance',
        program_id: prog.id,
        awarded_by: adminId,
        created_at: now,
      });
    }

    const totalUnitAttendance = db.attendances.filter((a) => {
      const p = db.programs.find((x) => x.id === a.program_id);
      return p?.unit_id === prog.unit_id && a.user_id === targetUserId;
    }).length;

    if (totalUnitAttendance >= 1) awardBadgeIfMissing(db, targetUserId, prog.unit_id, 'First Program');
    if (totalUnitAttendance >= 5) awardBadgeIfMissing(db, targetUserId, prog.unit_id, '5 Programs');
    if (totalUnitAttendance >= 10) awardBadgeIfMissing(db, targetUserId, prog.unit_id, '10 Programs');
    if (totalUnitAttendance >= 25) awardBadgeIfMissing(db, targetUserId, prog.unit_id, '25 Programs');

    saveDb(db);
  },

  awardPoints(
    unitId: string,
    input: {
      user_id: string;
      points: number;
      reason: string;
      source_type: PointSourceType;
      program_id?: string | null;
    },
    currentUserId: string | null
  ): PointLogEntry {
    const db = loadDb();
    const adminId = requireUnitAdminInDb(db, unitId, currentUserId);
    const entry: PointLogEntry = {
      id: newId('pl'),
      unit_id: unitId,
      user_id: input.user_id,
      points: input.points,
      reason: input.reason.trim(),
      source_type: input.source_type,
      program_id: input.program_id || null,
      awarded_by: adminId,
      created_at: new Date().toISOString(),
    };
    db.points_log.push(entry);

    if (input.source_type === 'volunteer') {
      awardBadgeIfMissing(db, input.user_id, unitId, 'Volunteer Star');
    } else if (input.source_type === 'lead') {
      awardBadgeIfMissing(db, input.user_id, unitId, 'Organiser');
    }

    saveDb(db);
    return entry;
  },

  getUnitPointsLogAdmin(unitId: string, currentUserId: string | null): PointLogEntry[] {
    const db = loadDb();
    requireUnitAdminInDb(db, unitId, currentUserId);
    return db.points_log
      .filter((pl) => pl.unit_id === unitId)
      .map((pl) => ({
        ...pl,
        user_name: db.users.find((u) => u.id === pl.user_id)?.full_name || 'Member',
        awarded_by_name: db.users.find((u) => u.id === pl.awarded_by)?.full_name || 'Admin',
      }))
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  },

  getMyDashboardData(currentUserId: string | null) {
    const uid = requireAuth(currentUserId);
    const db = loadDb();
    const memberships = db.unit_members
      .filter((m) => m.user_id === uid)
      .map((m) => {
        const unit = db.units.find((u) => u.id === m.unit_id)!;
        const unitPoints = db.points_log
          .filter((pl) => pl.unit_id === m.unit_id && pl.user_id === uid)
          .reduce((acc, r) => acc + r.points, 0);
        const badges = db.badges.filter((b) => b.unit_id === m.unit_id && b.user_id === uid);
        return {
          ...m,
          unit,
          total_points: unitPoints,
          level: calculateLevel(unitPoints),
          badges,
        };
      })
      .filter((x) => Boolean(x.unit));

    const createdUnits = db.units.filter((u) => u.created_by === uid);

    const rsvps = db.program_rsvps
      .filter((r) => r.user_id === uid && r.status === 'going')
      .map((r) => {
        const program = db.programs.find((p) => p.id === r.program_id);
        const unit = program ? db.units.find((u) => u.id === program.unit_id) : undefined;
        return { rsvp: r, program, unit };
      })
      .filter((x) => Boolean(x.program && x.unit));

    const pointsHistory = db.points_log
      .filter((pl) => pl.user_id === uid)
      .map((pl) => ({
        ...pl,
        unit_name: db.units.find((u) => u.id === pl.unit_id)?.name || 'Unit',
      }))
      .sort((a, b) => b.created_at.localeCompare(a.created_at));

    const attendanceHistory = db.attendances
      .filter((a) => a.user_id === uid)
      .map((a) => {
        const program = db.programs.find((p) => p.id === a.program_id);
        const unit = program ? db.units.find((u) => u.id === program.unit_id) : undefined;
        return { attendance: a, program, unit };
      })
      .filter((x) => Boolean(x.program && x.unit))
      .sort((a, b) => b.attendance.marked_at.localeCompare(a.attendance.marked_at));

    return {
      memberships,
      createdUnits,
      rsvps,
      pointsHistory,
      attendanceHistory,
    };
  },

  generateCheckInCode(programId: string, customExpiresAt: string | null, currentUserId: string | null): CheckInCode {
    const db = loadDb();
    const prog = db.programs.find((p) => p.id === programId);
    if (!prog) throw new Error('Program not found');
    const adminId = requireUnitAdminInDb(db, prog.unit_id, currentUserId);

    const code = Math.random().toString(36).substring(2, 8).toUpperCase();
    const expiresAt = customExpiresAt || computeCheckInExpiry(prog);
    const row: CheckInCode = {
      id: newId('cc'),
      program_id: programId,
      code,
      expires_at: expiresAt,
      created_by: adminId,
      created_at: new Date().toISOString(),
    };
    db.checkin_codes = db.checkin_codes.filter((c) => c.program_id !== programId);
    db.checkin_codes.push(row);
    saveDb(db);
    return row;
  },

  getActiveCheckInCodeAdmin(programId: string, currentUserId: string | null): CheckInCode | null {
    const db = loadDb();
    const prog = db.programs.find((p) => p.id === programId);
    if (!prog) return null;
    requireUnitAdminInDb(db, prog.unit_id, currentUserId);
    return db.checkin_codes.find((c) => c.program_id === programId) || null;
  },

  submitCheckInCode(programId: string, enteredCode: string, currentUserId: string | null): CheckInSubmission {
    const uid = requireAuth(currentUserId);
    const db = loadDb();
    const normalized = enteredCode.trim().toUpperCase();
    const nowIso = new Date().toISOString();
    const validCode = db.checkin_codes.find(
      (c) => c.program_id === programId && c.code.toUpperCase() === normalized && c.expires_at > nowIso
    );
    if (!validCode) {
      throw new Error('Invalid or expired check-in code.');
    }

    const existing = db.checkin_submissions.find(
      (s) => s.program_id === programId && s.user_id === uid
    );
    if (existing) {
      existing.code_entered = normalized;
      existing.status = 'pending';
      existing.submitted_at = nowIso;
      saveDb(db);
      return existing;
    }

    const sub: CheckInSubmission = {
      id: newId('sub'),
      program_id: programId,
      user_id: uid,
      code_entered: normalized,
      status: 'pending',
      submitted_at: nowIso,
    };
    db.checkin_submissions.push(sub);
    saveDb(db);
    return sub;
  },

  getMyCheckInSubmission(programId: string, currentUserId: string | null): CheckInSubmission | null {
    if (!currentUserId) return null;
    const db = loadDb();
    return (
      db.checkin_submissions.find((s) => s.program_id === programId && s.user_id === currentUserId) || null
    );
  },

  getCheckInSubmissionsAdmin(programId: string, currentUserId: string | null): CheckInSubmission[] {
    const db = loadDb();
    const prog = db.programs.find((p) => p.id === programId);
    if (!prog) throw new Error('Program not found');
    requireUnitAdminInDb(db, prog.unit_id, currentUserId);
    return db.checkin_submissions
      .filter((s) => s.program_id === programId)
      .map((s) => ({
        ...s,
        user_name: db.users.find((u) => u.id === s.user_id)?.full_name || 'Member',
      }));
  },

  confirmCheckInSubmission(submissionId: string, currentUserId: string | null): void {
    const db = loadDb();
    const sub = db.checkin_submissions.find((s) => s.id === submissionId);
    if (!sub) throw new Error('Submission not found');
    const prog = db.programs.find((p) => p.id === sub.program_id);
    if (!prog) throw new Error('Program not found');
    const adminId = requireUnitAdminInDb(db, prog.unit_id, currentUserId);

    sub.status = 'confirmed';
    sub.confirmed_by = adminId;
    sub.confirmed_at = new Date().toISOString();
    saveDb(db);

    this.markAttendance(sub.program_id, sub.user_id, adminId);
  },

  rejectCheckInSubmission(submissionId: string, currentUserId: string | null): void {
    const db = loadDb();
    const sub = db.checkin_submissions.find((s) => s.id === submissionId);
    if (!sub) throw new Error('Submission not found');
    const prog = db.programs.find((p) => p.id === sub.program_id);
    if (!prog) throw new Error('Program not found');
    requireUnitAdminInDb(db, prog.unit_id, currentUserId);

    sub.status = 'rejected';
    saveDb(db);
  },

  getAllUnitsPlatformAdmin(currentUserId: string | null): Unit[] {
    const db = loadDb();
    requirePlatformAdminInDb(db, currentUserId);
    return [...db.units].sort((a, b) => b.created_at.localeCompare(a.created_at));
  },

  updateUnitStatusPlatformAdmin(
    unitId: string,
    status: UnitStatus,
    rejectionReason: string | null,
    currentUserId: string | null
  ): void {
    const db = loadDb();
    requirePlatformAdminInDb(db, currentUserId);
    const unit = db.units.find((u) => u.id === unitId);
    if (!unit) throw new Error('Unit not found');
    unit.status = status;
    unit.rejection_reason = status === 'rejected' ? rejectionReason : null;

    if (status === 'approved') {
      const existingAdmin = db.unit_members.find(
        (m) => m.unit_id === unitId && m.user_id === unit.created_by
      );
      if (existingAdmin) {
        existingAdmin.role = 'admin';
        existingAdmin.status = 'approved';
      } else {
        db.unit_members.push({
          id: newId('um'),
          unit_id: unitId,
          user_id: unit.created_by,
          role: 'admin',
          status: 'approved',
          joined_at: new Date().toISOString(),
        });
      }
    }
    saveDb(db);
  },
};
