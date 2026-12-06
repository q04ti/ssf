-- SSF Unit Hub: Demo Seed Data (Karimbam Unit + 8 Demo Members + 1 Unit Admin + 1 Platform Admin)
-- Run this AFTER 001_initial_schema.sql in Supabase Dashboard -> SQL Editor.
-- Demo credentials created here are documented in README.md (DO NOT use in production).

do $$
declare
  v_platform_admin uuid := '11111111-1111-1111-1111-111111111100';
  v_unit_admin     uuid := '11111111-1111-1111-1111-111111111101';
  v_m1             uuid := '11111111-1111-1111-1111-111111111102';
  v_m2             uuid := '11111111-1111-1111-1111-111111111103';
  v_m3             uuid := '11111111-1111-1111-1111-111111111104';
  v_m4             uuid := '11111111-1111-1111-1111-111111111105';
  v_m5             uuid := '11111111-1111-1111-1111-111111111106';
  v_m6             uuid := '11111111-1111-1111-1111-111111111107';
  v_m7             uuid := '11111111-1111-1111-1111-111111111108';
  v_m8             uuid := '11111111-1111-1111-1111-111111111109';
  v_unit_id        uuid := '22222222-2222-2222-2222-222222222201';
  v_prog_past1     uuid := '33333333-3333-3333-3333-333333333301';
  v_prog_past2     uuid := '33333333-3333-3333-3333-333333333302';
  v_prog_up1       uuid := '33333333-3333-3333-3333-333333333303';
  v_prog_up2       uuid := '33333333-3333-3333-3333-333333333304';
  v_prog_up3       uuid := '33333333-3333-3333-3333-333333333305';
begin
  -- Helper insert into auth.users for demo logins (password: DemoPass123!)
  insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_user_meta_data, created_at, updated_at)
  values
    (v_platform_admin, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'platform@ssfhub.demo', crypt('DemoPass123!', gen_salt('bf')), now(), '{"full_name":"Platform Owner"}'::jsonb, now(), now()),
    (v_unit_admin,     '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'admin@karimbam.demo',  crypt('DemoPass123!', gen_salt('bf')), now(), '{"full_name":"Muhammed Rashid"}'::jsonb, now(), now()),
    (v_m1,             '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'fahad@karimbam.demo',  crypt('DemoPass123!', gen_salt('bf')), now(), '{"full_name":"Fahad Rahman"}'::jsonb, now(), now()),
    (v_m2,             '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'anas@karimbam.demo',   crypt('DemoPass123!', gen_salt('bf')), now(), '{"full_name":"Anas K"}'::jsonb, now(), now()),
    (v_m3,             '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'salman@karimbam.demo', crypt('DemoPass123!', gen_salt('bf')), now(), '{"full_name":"Salman Faris"}'::jsonb, now(), now()),
    (v_m4,             '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'nihal@karimbam.demo',  crypt('DemoPass123!', gen_salt('bf')), now(), '{"full_name":"Nihal P"}'::jsonb, now(), now()),
    (v_m5,             '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'shabeer@karimbam.demo',crypt('DemoPass123!', gen_salt('bf')), now(), '{"full_name":"Shabeer Ali"}'::jsonb, now(), now()),
    (v_m6,             '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'irfan@karimbam.demo',  crypt('DemoPass123!', gen_salt('bf')), now(), '{"full_name":"Irfan Habeeb"}'::jsonb, now(), now()),
    (v_m7,             '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'adnan@karimbam.demo',  crypt('DemoPass123!', gen_salt('bf')), now(), '{"full_name":"Adnan Siddique"}'::jsonb, now(), now()),
    (v_m8,             '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'junaid@karimbam.demo', crypt('DemoPass123!', gen_salt('bf')), now(), '{"full_name":"Junaid MK"}'::jsonb, now(), now())
  on conflict (id) do nothing;

  update public.profiles set is_platform_admin = true where id = v_platform_admin;

  -- Demo Unit: Karimbam Unit
  insert into public.units (id, name, slug, description, district, division, theme_colour, whatsapp_number, status, created_by)
  values (
    v_unit_id,
    'Karimbam Unit',
    'karimbam-unit',
    'Official unit hub for SSF Karimbam Unit under Taliparamba Division. Join weekly study circles, reading clubs, community drives, and Sahityotsav prep sessions.',
    'Kannur',
    'Taliparamba',
    '#059669',
    '919876543210',
    'approved',
    v_unit_admin
  )
  on conflict (id) do nothing;

  -- Memberships
  insert into public.unit_members (unit_id, user_id, role, status) values
    (v_unit_id, v_unit_admin, 'admin', 'approved'),
    (v_unit_id, v_m1, 'member', 'approved'),
    (v_unit_id, v_m2, 'member', 'approved'),
    (v_unit_id, v_m3, 'member', 'approved'),
    (v_unit_id, v_m4, 'member', 'approved'),
    (v_unit_id, v_m5, 'member', 'approved'),
    (v_unit_id, v_m6, 'member', 'approved'),
    (v_unit_id, v_m7, 'member', 'approved'),
    (v_unit_id, v_m8, 'member', 'approved')
  on conflict (unit_id, user_id) do nothing;

  -- 2 Past Programs with photos + 3 Upcoming Programs
  insert into public.programs (id, unit_id, title, description, category, date, start_time, end_time, venue, max_seats, image_url, photos, created_by) values
    (
      v_prog_past1, v_unit_id,
      'Unit Sahityotsav Prep & Debate Workshop',
      'Hands-on training session for unit students preparing for speech, essay, and quiz events.',
      'Literary',
      current_date - interval '14 days', '16:00', '18:30',
      'Karimbam Sunni Centre Hall', 40,
      'https://images.unsplash.com/photo-1523580494863-6f3031224c94?auto=format&fit=crop&w=900&q=80',
      array[
        'https://images.unsplash.com/photo-1523580494863-6f3031224c94?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1517486808906-6ca8b3f04846?auto=format&fit=crop&w=900&q=80'
      ],
      v_unit_admin
    ),
    (
      v_prog_past2, v_unit_id,
      'Weekend Campus Clean-Up & Tree Planting',
      'Morning community service drive around Karimbam Junction and Madrasa premises.',
      'Service',
      current_date - interval '6 days', '07:30', '10:00',
      'Karimbam Junction', null,
      'https://images.unsplash.com/photo-1559027615-cd4628902d4a?auto=format&fit=crop&w=900&q=80',
      array[
        'https://images.unsplash.com/photo-1559027615-cd4628902d4a?auto=format&fit=crop&w=900&q=80'
      ],
      v_unit_admin
    ),
    (
      v_prog_up1, v_unit_id,
      'Friday Evening Study Circle: Youth & Ethics',
      'Interactive 45-minute reading circle and Q&A led by senior unit volunteers. Light refreshments provided.',
      'Study Circle',
      current_date + interval '2 days', '19:15', '20:30',
      'Karimbam Unit Library Room', 25,
      'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&w=900&q=80',
      '{}',
      v_unit_admin
    ),
    (
      v_prog_up2, v_unit_id,
      'Exam Readiness & Career Guidance Meet',
      'Practical tips for Plus Two and Degree students on time management, scholarship portals, and study planning.',
      'Career',
      current_date + interval '7 days', '15:30', '17:30',
      'Darul Huda Auditorium, Karimbam', 60,
      'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=900&q=80',
      '{}',
      v_unit_admin
    ),
    (
      v_prog_up3, v_unit_id,
      'Monthly Book Review & Quiz Night',
      'Fast-paced team quiz and 10-minute book summary pitches. Open to all unit members!',
      'Quiz & Reading',
      current_date + interval '14 days', '18:30', '20:00',
      'Karimbam Sunni Centre Hall', 30,
      'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=900&q=80',
      '{}',
      v_unit_admin
    )
  on conflict (id) do nothing;

  -- RSVPs for upcoming programs
  insert into public.program_rsvps (program_id, user_id, status) values
    (v_prog_up1, v_m1, 'going'),
    (v_prog_up1, v_m2, 'going'),
    (v_prog_up1, v_m3, 'going'),
    (v_prog_up1, v_m4, 'going'),
    (v_prog_up2, v_m1, 'going'),
    (v_prog_up2, v_m5, 'going'),
    (v_prog_past1, v_m1, 'going'),
    (v_prog_past1, v_m2, 'going'),
    (v_prog_past2, v_m1, 'going')
  on conflict (program_id, user_id) do nothing;

  -- Circulars (3)
  insert into public.circulars (id, unit_id, title, body, category, published_at, created_by) values
    (
      '44444444-4444-4444-4444-444444444401', v_unit_id,
      'New Unit Committee & Monthly Program Calendar Released',
      'Assalamu Alaikum! Following the student council meeting, the new Karimbam Unit committee has launched this hub so every member can track upcoming programs, RSVP in one tap, and never miss a circular.',
      'Committee Notice',
      now() - interval '10 days',
      v_unit_admin
    ),
    (
      '44444444-4444-4444-4444-444444444402', v_unit_id,
      'Call for Volunteers: Exam Guidance & Book Bank Drive',
      'We are collecting gently used textbooks for Plus One, Plus Two, and Degree students. Volunteers who help organise the stall earn +20 points and the Volunteer Star badge.',
      'Volunteer Call',
      now() - interval '4 days',
      v_unit_admin
    ),
    (
      '44444444-4444-4444-4444-444444444403', v_unit_id,
      'Venue Check-In Code Rule for Attendance Points',
      'To keep points fair, attendance is confirmed only by unit committee members or via the venue check-in code displayed during the session. Remember to tap "I''m Coming" before attending for +5 bonus points!',
      'Guideline',
      now() - interval '1 day',
      v_unit_admin
    )
  on conflict (id) do nothing;

  -- Unit Updates / Shoutouts
  insert into public.unit_updates (id, unit_id, title, body, update_type, image_url, created_by, created_at) values
    (
      '55555555-5555-5555-5555-555555555501', v_unit_id,
      'Shoutout: Fahad Rahman reaches Gold Level!',
      'Congratulations to Fahad Rahman for crossing 300 points and unlocking Priority Seat access and the Gold Certificate.',
      'shoutout',
      null,
      v_unit_admin,
      now() - interval '2 days'
    )
  on conflict (id) do nothing;

  -- Attendance records (triggers automatically add +10 / +15 pts + badges!)
  insert into public.attendances (program_id, user_id, marked_by, marked_at) values
    (v_prog_past1, v_m1, v_unit_admin, now() - interval '14 days'),
    (v_prog_past1, v_m2, v_unit_admin, now() - interval '14 days'),
    (v_prog_past1, v_m3, v_unit_admin, now() - interval '14 days'),
    (v_prog_past1, v_m4, v_unit_admin, now() - interval '14 days'),
    (v_prog_past2, v_m1, v_unit_admin, now() - interval '6 days'),
    (v_prog_past2, v_m2, v_unit_admin, now() - interval '6 days'),
    (v_prog_past2, v_m5, v_unit_admin, now() - interval '6 days'),
    (v_prog_past2, v_m6, v_unit_admin, now() - interval '6 days')
  on conflict (program_id, user_id) do nothing;

  -- Additional earned points across the 8 members so leaderboard spans Gold, Silver, Bronze, New Member
  insert into public.points_log (unit_id, user_id, points, reason, source_type, program_id, awarded_by, created_at) values
    (v_unit_id, v_m1, 30, 'Led Sahityotsav Prep Workshop', 'lead', v_prog_past1, v_unit_admin, now() - interval '13 days'),
    (v_unit_id, v_m1, 20, 'Volunteered at Clean-Up Drive', 'volunteer', v_prog_past2, v_unit_admin, now() - interval '5 days'),
    (v_unit_id, v_m1, 250, 'Consistent Term Participation & Mentoring', 'manual', null, v_unit_admin, now() - interval '3 days'),
    (v_unit_id, v_m2, 30, 'Won Unit Essay Competition', 'win', v_prog_past1, v_unit_admin, now() - interval '13 days'),
    (v_unit_id, v_m2, 20, 'Volunteered for Library Setup', 'volunteer', null, v_unit_admin, now() - interval '4 days'),
    (v_unit_id, v_m2, 110, 'Monthly Study Circle Series Completion', 'manual', null, v_unit_admin, now() - interval '2 days'),
    (v_unit_id, v_m3, 20, 'Volunteered at Registration Desk', 'volunteer', v_prog_past1, v_unit_admin, now() - interval '13 days'),
    (v_unit_id, v_m3, 60, 'Active Quiz Team Lead', 'lead', null, v_unit_admin, now() - interval '3 days'),
    (v_unit_id, v_m4, 20, 'Poster & WhatsApp Invite Design', 'volunteer', null, v_unit_admin, now() - interval '4 days'),
    (v_unit_id, v_m4, 30, 'Book Bank Coordination', 'lead', null, v_unit_admin, now() - interval '2 days'),
    (v_unit_id, v_m5, 20, 'Equipment & Sound Arrangement', 'volunteer', v_prog_past2, v_unit_admin, now() - interval '5 days'),
    (v_unit_id, v_m6, 15, 'Active Participation Bonus', 'manual', null, v_unit_admin, now() - interval '5 days'),
    (v_unit_id, v_m7, 20, 'Helped distribute notices', 'volunteer', null, v_unit_admin, now() - interval '2 days');
end $$;
