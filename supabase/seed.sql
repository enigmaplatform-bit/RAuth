-- ============================================================================
-- ⚠️  DEV-ONLY SEED DATA — DO NOT RUN IN PRODUCTION  ⚠️
-- ============================================================================
-- Run this ONLY in local or staging/dev Supabase environments after all
-- migrations (0001 through 0005) have been applied.
--
-- Inserts sample auth users (non-login showcase accounts), creator profiles,
-- long-form videos, Klips (is_short = true), live broadcasts, arena battles,
-- community posts, and hashtags for local testing.
-- ============================================================================

-- 1. Sample Auth Users (triggers public.handle_new_user() automatically)
insert into auth.users (
  id,
  instance_id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at,
  confirmation_token,
  email_change,
  email_change_token_new,
  recovery_token
)
values
  (
    '11111111-1111-4111-8111-111111111101',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'dev-antonio@example.invalid',
    '',
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"handle":"codewithantonio","display_name":"Code With Antonio","avatar_url":"https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&auto=format&fit=crop&q=80"}'::jsonb,
    now() - interval '60 days',
    now(),
    '', '', '', ''
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'dev-politics@example.invalid',
    '',
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"handle":"mykrowavetvjmpolitics","display_name":"Mykro wave TV JM Politics","avatar_url":"https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&auto=format&fit=crop&q=80"}'::jsonb,
    now() - interval '45 days',
    now(),
    '', '', '', ''
  ),
  (
    '11111111-1111-4111-8111-111111111103',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'dev-local@example.invalid',
    '',
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"handle":"mykrowavetvjmlocal","display_name":"Mykro Wave TV JM Local","avatar_url":"https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=120&auto=format&fit=crop&q=80"}'::jsonb,
    now() - interval '35 days',
    now(),
    '', '', '', ''
  ),
  (
    '11111111-1111-4111-8111-111111111104',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'dev-relentless@example.invalid',
    '',
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"handle":"relentless","display_name":"Relentless","avatar_url":"https://images.unsplash.com/photo-1566492031773-4f4e44671857?w=120&auto=format&fit=crop&q=80"}'::jsonb,
    now() - interval '30 days',
    now(),
    '', '', '', ''
  )
on conflict (id) do nothing;

-- 2. Enrich Dev Creator Profiles (runs as SQL Editor postgres admin role)
update public.profiles
set
  banner_url = 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1200&auto=format&fit=crop&q=80',
  bio = 'Building full-stack video and live-streaming platforms on Rauth | React + TypeScript + Supabase',
  verified = true,
  is_monetization_eligible = true
where id = '11111111-1111-4111-8111-111111111101';

update public.profiles
set
  banner_url = 'https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=1200&auto=format&fit=crop&q=80',
  bio = 'Daily political commentary, civic roundtables, and live parliamentary coverage.',
  verified = true,
  is_monetization_eligible = true
where id = '11111111-1111-4111-8111-111111111102';

update public.profiles
set
  banner_url = 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=1200&auto=format&fit=crop&q=80',
  bio = 'Community dispatches, breaking local coverage, and street interviews.',
  verified = true,
  is_monetization_eligible = true
where id = '11111111-1111-4111-8111-111111111103';

update public.profiles
set
  banner_url = 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=1200&auto=format&fit=crop&q=80',
  bio = 'High-intensity competitive gaming, live arena battles, and creator streams.',
  verified = true,
  is_monetization_eligible = true
where id = '11111111-1111-4111-8111-111111111104';

-- 3. Sample Videos & Klips
insert into public.videos (
  id, author_id, title, description, category, thumbnail_url, video_url, duration, views, likes, is_short, created_at
)
values
  (
    '22222222-2222-4222-8222-222222222201',
    '11111111-1111-4111-8111-111111111101',
    'Build a Full-Stack Live Streaming Platform with React & Supabase',
    'Step-by-step architecture walkthrough covering Row Level Security, real-time chat, and low-latency streaming.',
    'Technology',
    'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=800&auto=format&fit=crop&q=80',
    'https://assets.mixkit.co/videos/preview/mixkit-software-developer-working-on-code-screen-41352-large.mp4',
    '42:15',
    245000,
    18400,
    false,
    now() - interval '3 days'
  ),
  (
    '22222222-2222-4222-8222-222222222202',
    '11111111-1111-4111-8111-111111111102',
    'Town Hall Policy Breakdown: Infrastructure & Media Independence',
    'Independent analysis of this week''s legislative session and community Q&A.',
    'Society',
    'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=800&auto=format&fit=crop&q=80',
    'https://assets.mixkit.co/videos/preview/mixkit-people-having-a-video-conference-41361-large.mp4',
    '28:40',
    89200,
    6410,
    false,
    now() - interval '2 days'
  ),
  (
    '22222222-2222-4222-8222-222222222203',
    '11111111-1111-4111-8111-111111111104',
    'Arena Finals Highlight Reel: 1v1 Clutch Round in Overtime',
    'Full breakdown of the decisive final round in the Rauth Creator Cup.',
    'Games',
    'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800&auto=format&fit=crop&q=80',
    'https://assets.mixkit.co/videos/preview/mixkit-gamer-playing-in-a-dark-room-with-neon-lights-41357-large.mp4',
    '16:08',
    164000,
    14900,
    false,
    now() - interval '1 day'
  ),
  (
    '22222222-2222-4222-8222-222222222204',
    '11111111-1111-4111-8111-111111111101',
    '3 TypeScript & Postgres Security Tips in 45 Seconds',
    'Lock down sensitive balance columns before shipping to production.',
    'Education',
    'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=500&auto=format&fit=crop&q=80',
    'https://assets.mixkit.co/videos/preview/mixkit-vertical-portrait-of-a-woman-coding-41353-large.mp4',
    '0:45',
    532000,
    42100,
    true,
    now() - interval '12 hours'
  )
on conflict (id) do nothing;

-- 4. Sample Hashtags
insert into public.hashtags (id, tag, usage_count)
values
  ('33333333-3333-4333-8333-333333333301', 'webdev', 1240),
  ('33333333-3333-4333-8333-333333333302', 'supabase', 890),
  ('33333333-3333-4333-8333-333333333303', 'livebattle', 2150)
on conflict (tag) do nothing;

insert into public.video_hashtags (video_id, hashtag_id)
values
  ('22222222-2222-4222-8222-222222222201', '33333333-3333-4333-8333-333333333301'),
  ('22222222-2222-4222-8222-222222222201', '33333333-3333-4333-8333-333333333302'),
  ('22222222-2222-4222-8222-222222222203', '33333333-3333-4333-8333-333333333303')
on conflict do nothing;

-- 5. Sample Live Broadcast & Arena Battle
insert into public.broadcasts (id, host_id, title, category, preview_image, viewer_count, is_live)
values
  (
    '44444444-4444-4444-8444-444444444401',
    '11111111-1111-4111-8111-111111111104',
    'LIVE: Ranked Gauntlet & Viewer Games',
    'Games',
    'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=800&auto=format&fit=crop&q=80',
    3840,
    true
  )
on conflict (id) do nothing;

insert into public.battles (id, creator_left_id, creator_right_id, title, category, round, max_rounds, status)
values
  (
    '55555555-5555-4555-8555-555555555501',
    '11111111-1111-4111-8111-111111111104',
    '11111111-1111-4111-8111-111111111101',
    'Creator Speedrun Duel: 15-Minute Build Challenge',
    'Code Arena',
    2,
    3,
    'live'
  )
on conflict (id) do nothing;

-- 6. Sample Community Post
insert into public.posts (id, author_id, caption, image_url, likes)
values
  (
    '66666666-6666-4666-8666-666666666601',
    '11111111-1111-4111-8111-111111111103',
    'On the ground covering tonight''s neighborhood summit — drop your questions below!',
    'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=800&auto=format&fit=crop&q=80',
    1240
  )
on conflict (id) do nothing;
