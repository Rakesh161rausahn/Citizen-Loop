-- Demo seed data for Citizen Loop (user/admin roles)

create extension if not exists "pgcrypto";

-- Create auth users if they do not exist.
do $$
declare
  v_user_id uuid;
begin
  if not exists (select 1 from auth.users where email = 'admin@citizenloop.local') then
    v_user_id := gen_random_uuid();
    insert into auth.users (
      instance_id,
      id,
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
    ) values (
      '00000000-0000-0000-0000-000000000000',
      v_user_id,
      'authenticated',
      'authenticated',
      'admin@citizenloop.local',
      crypt('Rakesh16', gen_salt('bf')),
      now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"name":"Rakesh16"}'::jsonb,
      now(),
      now(),
      '',
      '',
      '',
      ''
    );

    insert into auth.identities (
      id,
      user_id,
      identity_data,
      provider,
      provider_id,
      last_sign_in_at,
      created_at,
      updated_at
    ) values (
      gen_random_uuid(),
      v_user_id,
      jsonb_build_object('sub', v_user_id::text, 'email', 'admin@citizenloop.local'),
      'email',
      'admin@citizenloop.local',
      now(),
      now(),
      now()
    );
  end if;

  if not exists (select 1 from auth.users where email = 'user1@citizenloop.local') then
    v_user_id := gen_random_uuid();
    insert into auth.users (
      instance_id,
      id,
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
    ) values (
      '00000000-0000-0000-0000-000000000000',
      v_user_id,
      'authenticated',
      'authenticated',
      'user1@citizenloop.local',
      crypt('User12345', gen_salt('bf')),
      now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"name":"Demo User One"}'::jsonb,
      now(),
      now(),
      '',
      '',
      '',
      ''
    );

    insert into auth.identities (
      id,
      user_id,
      identity_data,
      provider,
      provider_id,
      last_sign_in_at,
      created_at,
      updated_at
    ) values (
      gen_random_uuid(),
      v_user_id,
      jsonb_build_object('sub', v_user_id::text, 'email', 'user1@citizenloop.local'),
      'email',
      'user1@citizenloop.local',
      now(),
      now(),
      now()
    );
  end if;

  if not exists (select 1 from auth.users where email = 'user2@citizenloop.local') then
    v_user_id := gen_random_uuid();
    insert into auth.users (
      instance_id,
      id,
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
    ) values (
      '00000000-0000-0000-0000-000000000000',
      v_user_id,
      'authenticated',
      'authenticated',
      'user2@citizenloop.local',
      crypt('User12345', gen_salt('bf')),
      now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"name":"Demo User Two"}'::jsonb,
      now(),
      now(),
      '',
      '',
      '',
      ''
    );

    insert into auth.identities (
      id,
      user_id,
      identity_data,
      provider,
      provider_id,
      last_sign_in_at,
      created_at,
      updated_at
    ) values (
      gen_random_uuid(),
      v_user_id,
      jsonb_build_object('sub', v_user_id::text, 'email', 'user2@citizenloop.local'),
      'email',
      'user2@citizenloop.local',
      now(),
      now(),
      now()
    );
  end if;
end
$$;

-- Ensure profiles exist and roles are correct.
insert into public.profiles (id, role, name)
select id, 'admin', 'Rakesh16'
from auth.users
where email = 'admin@citizenloop.local'
on conflict (id) do update set role = excluded.role, name = excluded.name;

insert into public.profiles (id, role, name)
select id, 'user', 'Demo User One'
from auth.users
where email = 'user1@citizenloop.local'
on conflict (id) do update set role = excluded.role, name = excluded.name;

insert into public.profiles (id, role, name)
select id, 'user', 'Demo User Two'
from auth.users
where email = 'user2@citizenloop.local'
on conflict (id) do update set role = excluded.role, name = excluded.name;

-- Seed 10 issues with mixed lifecycle states.
with ids as (
  select
    (select id from auth.users where email = 'user1@citizenloop.local') as user1_id,
    (select id from auth.users where email = 'user2@citizenloop.local') as user2_id
),
seed as (
  select * from (values
    ('10000000-0000-4000-8000-000000000001'::uuid, 1, 'Overflowing public bins', 'Bins overflowing after weekend market.', 'Waste', 'High', 'In Progress', 'Sanitation', 40.7128::double precision, -74.0060::double precision, 'Market Street', null::text, now() - interval '9 days', now() - interval '1 day', now() + interval '1 day', null::timestamptz, 11, '11.6', null::text, null::text),
    ('10000000-0000-4000-8000-000000000002'::uuid, 2, 'Streetlight outage', 'Intersection is dark and unsafe at night.', 'Streetlight', 'Medium', 'Assigned', 'Electrical', 40.7155::double precision, -74.0038::double precision, 'Pine Ave', null::text, now() - interval '7 days', now() - interval '2 days', now() + interval '2 days', null::timestamptz, 7, '7.3', null::text, null::text),
    ('10000000-0000-4000-8000-000000000003'::uuid, 1, 'Water leak on sidewalk', 'Continuous leak causing puddles and slip risk.', 'Water', 'High', 'Reviewed', 'Water', 40.7098::double precision, -74.0103::double precision, 'Riverfront Walk', null::text, now() - interval '6 days', now() - interval '3 days', now() + interval '1 day', null::timestamptz, 6, '6.3', null::text, null::text),
    ('10000000-0000-4000-8000-000000000004'::uuid, 2, 'Potholes on main road', 'Multiple potholes affecting traffic flow.', 'Road', 'Medium', 'Assigned', 'Roads', 40.7182::double precision, -74.0121::double precision, '7th Avenue', null::text, now() - interval '8 days', now() - interval '2 days', now() + interval '3 days', null::timestamptz, 9, '9.1', null::text, null::text),
    ('10000000-0000-4000-8000-000000000005'::uuid, 1, 'Fallen tree blocking lane', 'Tree down after storm, lane blocked.', 'Hazard', 'High', 'Resolved', 'Hazards', 40.7201::double precision, -74.0025::double precision, 'Oak Street', null::text, now() - interval '12 days', now() - interval '4 days', now() - interval '5 days', now() - interval '4 days', 11, '11.5', 'Lane cleared and debris removed.', 'Before/after photos captured by field team.'),
    ('10000000-0000-4000-8000-000000000006'::uuid, 2, 'Illegal dumping', 'Construction debris dumped near alley.', 'Waste', 'Low', 'Submitted', null, 40.7081::double precision, -74.0159::double precision, 'Alley 4B', null::text, now() - interval '2 days', now() - interval '2 days', now() + interval '5 days', null::timestamptz, 11, '11.6', null::text, null::text),
    ('10000000-0000-4000-8000-000000000007'::uuid, 1, 'Flooded underpass', 'Drainage clogged, water pooling.', 'Water', 'High', 'In Progress', 'Water', 40.7232::double precision, -74.0088::double precision, 'Underpass 12', null::text, now() - interval '5 days', now() - interval '1 day', now() + interval '1 day', null::timestamptz, 6, '6.3', null::text, null::text),
    ('10000000-0000-4000-8000-000000000008'::uuid, 2, 'Crosswalk paint faded', 'Crosswalk lines barely visible.', 'Road', 'Low', 'Reviewed', 'Roads', 40.7260::double precision, -74.0004::double precision, 'School Zone', null::text, now() - interval '10 days', now() - interval '5 days', now() + interval '4 days', null::timestamptz, 9, '9.1', null::text, null::text),
    ('10000000-0000-4000-8000-000000000009'::uuid, 1, 'Broken traffic signal', 'Signal stuck on red, causing congestion.', 'Hazard', 'High', 'Resolved', 'Hazards', 40.7303::double precision, -74.0041::double precision, 'Broadway & 5th', null::text, now() - interval '14 days', now() - interval '6 days', now() - interval '7 days', now() - interval '6 days', 11, '11.5', 'Signal controller replaced and tested.', 'Signal now cycling normally.'),
    ('10000000-0000-4000-8000-000000000010'::uuid, 2, 'Graffiti cleanup request', 'Graffiti on public wall.', 'Other', 'Low', 'Closed', 'Sanitation', 40.7328::double precision, -74.0095::double precision, 'Community Center', null::text, now() - interval '20 days', now() - interval '12 days', now() - interval '10 days', now() - interval '12 days', 16, '16.6', 'Area cleaned and anti-graffiti coat applied.', 'Closed after citizen verification.')
  ) as t(
    id,
    reporter_slot,
    title,
    description,
    category,
    priority,
    status,
    department,
    lat,
    lng,
    address_text,
    image_url,
    created_at,
    updated_at,
    sla_deadline,
    resolved_at,
    sdg_goal,
    sdg_target,
    resolution_note,
    resolution_proof_note
  )
)
insert into public.issues (
  id,
  reporter_id,
  title,
  description,
  category,
  priority,
  status,
  department,
  lat,
  lng,
  address_text,
  image_url,
  created_at,
  updated_at,
  sla_deadline,
  resolved_at,
  sdg_goal,
  sdg_target,
  resolution_note,
  resolution_proof_note
)
select
  s.id,
  case when s.reporter_slot = 1 then ids.user1_id else ids.user2_id end as reporter_id,
  s.title,
  s.description,
  s.category,
  s.priority,
  s.status,
  s.department,
  s.lat,
  s.lng,
  s.address_text,
  s.image_url,
  s.created_at,
  s.updated_at,
  s.sla_deadline,
  s.resolved_at,
  s.sdg_goal,
  s.sdg_target,
  s.resolution_note,
  s.resolution_proof_note
from seed s
cross join ids
on conflict (id) do update
set
  reporter_id = excluded.reporter_id,
  title = excluded.title,
  description = excluded.description,
  category = excluded.category,
  priority = excluded.priority,
  status = excluded.status,
  department = excluded.department,
  lat = excluded.lat,
  lng = excluded.lng,
  address_text = excluded.address_text,
  image_url = excluded.image_url,
  updated_at = excluded.updated_at,
  sla_deadline = excluded.sla_deadline,
  resolved_at = excluded.resolved_at,
  sdg_goal = excluded.sdg_goal,
  sdg_target = excluded.sdg_target,
  resolution_note = excluded.resolution_note,
  resolution_proof_note = excluded.resolution_proof_note;

delete from public.issue_timeline
where issue_id in (
  '10000000-0000-4000-8000-000000000001'::uuid,
  '10000000-0000-4000-8000-000000000002'::uuid,
  '10000000-0000-4000-8000-000000000003'::uuid,
  '10000000-0000-4000-8000-000000000004'::uuid,
  '10000000-0000-4000-8000-000000000005'::uuid,
  '10000000-0000-4000-8000-000000000006'::uuid,
  '10000000-0000-4000-8000-000000000007'::uuid,
  '10000000-0000-4000-8000-000000000008'::uuid,
  '10000000-0000-4000-8000-000000000009'::uuid,
  '10000000-0000-4000-8000-000000000010'::uuid
);

-- Deterministic timeline history for seeded issues.
with ids as (
  select
    (select id from auth.users where email = 'admin@citizenloop.local') as admin_id,
    (select id from auth.users where email = 'user1@citizenloop.local') as user1_id,
    (select id from auth.users where email = 'user2@citizenloop.local') as user2_id
),
timeline_seed as (
  select * from (values
    ('20000000-0000-4000-8000-000000000001'::uuid, '10000000-0000-4000-8000-000000000001'::uuid, 'Submitted', 'Issue submitted by user.', 'user1', now() - interval '9 days'),
    ('20000000-0000-4000-8000-000000000002'::uuid, '10000000-0000-4000-8000-000000000001'::uuid, 'Reviewed', 'Marked for sanitation review.', 'admin', now() - interval '7 days'),
    ('20000000-0000-4000-8000-000000000003'::uuid, '10000000-0000-4000-8000-000000000001'::uuid, 'In Progress', 'Cleanup crew dispatched.', 'admin', now() - interval '1 day'),

    ('20000000-0000-4000-8000-000000000004'::uuid, '10000000-0000-4000-8000-000000000002'::uuid, 'Submitted', 'Issue submitted by user.', 'user2', now() - interval '7 days'),
    ('20000000-0000-4000-8000-000000000005'::uuid, '10000000-0000-4000-8000-000000000002'::uuid, 'Assigned', 'Assigned to electrical maintenance.', 'admin', now() - interval '2 days'),

    ('20000000-0000-4000-8000-000000000006'::uuid, '10000000-0000-4000-8000-000000000003'::uuid, 'Submitted', 'Issue submitted by user.', 'user1', now() - interval '6 days'),
    ('20000000-0000-4000-8000-000000000007'::uuid, '10000000-0000-4000-8000-000000000003'::uuid, 'Reviewed', 'Inspection completed, awaiting assignment.', 'admin', now() - interval '3 days'),

    ('20000000-0000-4000-8000-000000000008'::uuid, '10000000-0000-4000-8000-000000000004'::uuid, 'Submitted', 'Issue submitted by user.', 'user2', now() - interval '8 days'),
    ('20000000-0000-4000-8000-000000000009'::uuid, '10000000-0000-4000-8000-000000000004'::uuid, 'Assigned', 'Road repair team queued.', 'admin', now() - interval '2 days'),

    ('20000000-0000-4000-8000-000000000010'::uuid, '10000000-0000-4000-8000-000000000005'::uuid, 'Submitted', 'Issue submitted by user.', 'user1', now() - interval '12 days'),
    ('20000000-0000-4000-8000-000000000011'::uuid, '10000000-0000-4000-8000-000000000005'::uuid, 'In Progress', 'Hazard team removed obstruction.', 'admin', now() - interval '5 days'),
    ('20000000-0000-4000-8000-000000000012'::uuid, '10000000-0000-4000-8000-000000000005'::uuid, 'Resolved', 'Lane reopened and verified.', 'admin', now() - interval '4 days'),

    ('20000000-0000-4000-8000-000000000013'::uuid, '10000000-0000-4000-8000-000000000006'::uuid, 'Submitted', 'Issue submitted by user.', 'user2', now() - interval '2 days'),

    ('20000000-0000-4000-8000-000000000014'::uuid, '10000000-0000-4000-8000-000000000007'::uuid, 'Submitted', 'Issue submitted by user.', 'user1', now() - interval '5 days'),
    ('20000000-0000-4000-8000-000000000015'::uuid, '10000000-0000-4000-8000-000000000007'::uuid, 'In Progress', 'Drainage crew working on blockage.', 'admin', now() - interval '1 day'),

    ('20000000-0000-4000-8000-000000000016'::uuid, '10000000-0000-4000-8000-000000000008'::uuid, 'Submitted', 'Issue submitted by user.', 'user2', now() - interval '10 days'),
    ('20000000-0000-4000-8000-000000000017'::uuid, '10000000-0000-4000-8000-000000000008'::uuid, 'Reviewed', 'Surveyor requested repaint schedule.', 'admin', now() - interval '5 days'),

    ('20000000-0000-4000-8000-000000000018'::uuid, '10000000-0000-4000-8000-000000000009'::uuid, 'Submitted', 'Issue submitted by user.', 'user1', now() - interval '14 days'),
    ('20000000-0000-4000-8000-000000000019'::uuid, '10000000-0000-4000-8000-000000000009'::uuid, 'Resolved', 'Signal restored and monitored.', 'admin', now() - interval '6 days'),

    ('20000000-0000-4000-8000-000000000020'::uuid, '10000000-0000-4000-8000-000000000010'::uuid, 'Submitted', 'Issue submitted by user.', 'user2', now() - interval '20 days'),
    ('20000000-0000-4000-8000-000000000021'::uuid, '10000000-0000-4000-8000-000000000010'::uuid, 'Closed', 'Cleanup completed and closed.', 'admin', now() - interval '12 days')
  ) as t(id, issue_id, status, comment, actor, created_at)
)
insert into public.issue_timeline (id, issue_id, status, comment, created_by, created_at)
select
  t.id,
  t.issue_id,
  t.status,
  t.comment,
  case
    when t.actor = 'admin' then ids.admin_id
    when t.actor = 'user1' then ids.user1_id
    else ids.user2_id
  end as created_by,
  t.created_at
from timeline_seed t
cross join ids
on conflict (id) do update
set
  status = excluded.status,
  comment = excluded.comment,
  created_by = excluded.created_by,
  created_at = excluded.created_at;

-- Optional internal admin notes for demo.
with ids as (
  select (select id from auth.users where email = 'admin@citizenloop.local') as admin_id
)
insert into public.issue_internal_notes (issue_id, note, updated_by, updated_at)
select *
from (
  values
    ('10000000-0000-4000-8000-000000000001'::uuid, 'Escalate if not cleared before weekend event.', now() - interval '10 hours'),
    ('10000000-0000-4000-8000-000000000005'::uuid, 'Coordinate with emergency response logs for closure proof.', now() - interval '2 days'),
    ('10000000-0000-4000-8000-000000000009'::uuid, 'Monitor this junction for 48h after repair.', now() - interval '1 day')
) as n(issue_id, note, updated_at)
cross join ids
on conflict (issue_id) do update
set
  note = excluded.note,
  updated_by = excluded.updated_by,
  updated_at = excluded.updated_at;
