create extension if not exists pgcrypto;

insert into storage.buckets (id, name, public) values ('invitation-assets', 'invitation-assets', true) on conflict (id) do nothing;

create table if not exists public.invitations (
  id uuid primary key default gen_random_uuid(), owner_id uuid references auth.users(id) on delete cascade, slug text not null unique, event_type text not null, first_name text not null,
  second_name text, age text, date date not null, time time not null, venue text not null, address text not null default '', maps text,
  message text not null default '', template text not null default 'Elegant Gold', plan text not null default 'starter',
  expires_at timestamptz, views integer not null default 0, cover_photo_url text, gallery_urls jsonb not null default '[]'::jsonb,
  events jsonb not null default '[]'::jsonb, dress_code text, travel_info text, music_url text, created_at timestamptz not null default now()
);

alter table public.invitations add column if not exists owner_id uuid references auth.users(id) on delete cascade;
alter table public.invitations add column if not exists cover_photo_url text;
alter table public.invitations add column if not exists gallery_urls jsonb not null default '[]'::jsonb;
alter table public.invitations add column if not exists events jsonb not null default '[]'::jsonb;
alter table public.invitations add column if not exists dress_code text;
alter table public.invitations add column if not exists travel_info text;
alter table public.invitations add column if not exists music_url text;
alter table public.invitations add column if not exists views_by_place jsonb default '{}'::jsonb;
alter table public.invitations add column if not exists contact text;
alter table public.invitations add column if not exists shagun_upi text;
alter table public.invitations add column if not exists registry_url text;
alter table public.invitations add column if not exists layout_type text default 'classic';
alter table public.invitations add column if not exists custom_domain text;
alter table public.invitations add column if not exists white_label boolean not null default false;
create unique index if not exists invitations_custom_domain_idx on public.invitations (lower(custom_domain)) where custom_domain is not null;

create table if not exists public.rsvps (
  id uuid primary key default gen_random_uuid(), invitation_id uuid not null references public.invitations(id) on delete cascade,
  name text not null, guest_count integer not null default 1 check (guest_count > 0), response text not null default 'attending', event_name text, message text not null default '', checked_in boolean not null default false, created_at timestamptz not null default now()
);

create table if not exists public.manual_guests (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  name text not null,
  phone text not null,
  group_name text not null default 'Friends',
  guest_count integer not null default 1 check (guest_count between 1 and 100),
  meal text not null default 'Not specified',
  status text not null default 'Pending' check (status in ('Confirmed', 'Maybe', 'Declined', 'Pending')),
  checked_in boolean not null default false,
  event text,
  created_at timestamptz not null default now(),
  unique (invitation_id, phone)
);

alter table public.rsvps add column if not exists event_name text;
alter table public.rsvps add column if not exists checked_in boolean not null default false;

alter table public.invitations enable row level security;
alter table public.rsvps enable row level security;
alter table public.manual_guests enable row level security;
revoke all on public.invitations from anon, authenticated;
revoke all on public.rsvps from anon, authenticated;
revoke all on public.manual_guests from anon, authenticated;
grant all on public.invitations to service_role;
grant all on public.rsvps to service_role;
grant all on public.manual_guests to service_role;

create index if not exists invitations_created_at_idx on public.invitations (created_at desc);
create index if not exists invitations_expires_at_idx on public.invitations (expires_at);
create index if not exists invitations_template_idx on public.invitations (template);
create index if not exists invitations_plan_idx on public.invitations (plan);
create index if not exists invitations_owner_id_idx on public.invitations (owner_id);
create index if not exists rsvps_invitation_response_idx on public.rsvps (invitation_id, response);
create index if not exists rsvps_created_at_idx on public.rsvps (created_at desc);
create index if not exists manual_guests_invitation_idx on public.manual_guests (invitation_id, created_at);

-- Shared, atomic request limits for serverless and multi-instance deployments.
create table if not exists public.api_rate_limits (
  bucket_key text primary key,
  hit_count integer not null,
  reset_at timestamptz not null
);
alter table public.api_rate_limits enable row level security;
revoke all on public.api_rate_limits from anon, authenticated;
grant all on public.api_rate_limits to service_role;
create index if not exists api_rate_limits_reset_at_idx on public.api_rate_limits (reset_at);

create or replace function public.consume_api_rate_limit(p_key text, p_window_ms integer, p_max integer)
returns table(allowed boolean, remaining integer, reset_at timestamptz)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := clock_timestamp();
  v_window interval := make_interval(secs => greatest(1, least(86400000, p_window_ms))::double precision / 1000.0);
  v_max integer := greatest(1, least(100000, p_max));
begin
  if p_key is null or length(p_key) <> 64 then
    raise exception 'invalid rate limit key';
  end if;

  insert into public.api_rate_limits as current_bucket (bucket_key, hit_count, reset_at)
  values (p_key, 1, v_now + v_window)
  on conflict (bucket_key) do update
  set hit_count = case
        when current_bucket.reset_at <= v_now then 1
        else current_bucket.hit_count + 1
      end,
      reset_at = case
        when current_bucket.reset_at <= v_now then v_now + v_window
        else current_bucket.reset_at
      end;

  return query
  select current_bucket.hit_count <= v_max,
         greatest(0, v_max - current_bucket.hit_count),
         current_bucket.reset_at
  from public.api_rate_limits as current_bucket
  where current_bucket.bucket_key = p_key;

  if random() < 0.001 then
    delete from public.api_rate_limits where api_rate_limits.reset_at < v_now - interval '1 day';
  end if;
end;
$$;

revoke all on function public.consume_api_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_api_rate_limit(text, integer, integer) to service_role;

-- Atomically replaces the manually managed guest list for one invitation.
create or replace function public.replace_manual_guests(p_invitation_id uuid, p_rows jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.manual_guests where invitation_id = p_invitation_id;

  insert into public.manual_guests (
    invitation_id, name, phone, group_name, guest_count, meal, status, checked_in, event
  )
  select
    p_invitation_id,
    row_data->>'name',
    row_data->>'phone',
    coalesce(nullif(row_data->>'group', ''), 'Friends'),
    greatest(1, least(100, coalesce(nullif(row_data->>'guests', '')::integer, 1))),
    coalesce(nullif(row_data->>'meal', ''), 'Not specified'),
    case when row_data->>'status' in ('Confirmed', 'Maybe', 'Declined', 'Pending') then row_data->>'status' else 'Pending' end,
    coalesce((row_data->>'checkedIn')::boolean, false),
    nullif(row_data->>'event', '')
  from jsonb_array_elements(coalesce(p_rows, '[]'::jsonb)) as row_data;
end;
$$;

revoke all on function public.replace_manual_guests(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.replace_manual_guests(uuid, jsonb) to service_role;

create or replace function public.get_admin_overview_metrics()
returns jsonb
language sql
security definer
set search_path = public
as $$
  with inv_stats as (
    select
      count(*)::int as total_invitations,
      count(*) filter (where expires_at is null or expires_at >= now())::int as active_count,
      count(*) filter (where expires_at is not null and expires_at < now())::int as expired_count,
      coalesce(sum(views), 0)::bigint as total_views
    from public.invitations
  ),
  rsvp_stats as (
    select
      count(*)::int as total_rsvps,
      count(*) filter (where response = 'attending')::int as attending_rsvps,
      count(*) filter (where response = 'declined')::int as declined_rsvps,
      count(*) filter (where response = 'maybe')::int as maybe_rsvps
    from public.rsvps
  ),
  rsvps_per_inv as (
    select
      invitation_id,
      count(*)::int as rsvp_count,
      count(*) filter (where response = 'attending')::int as attending_count
    from public.rsvps
    group by invitation_id
  ),
  template_agg as (
    select
      coalesce(nullif(i.template, ''), 'Elegant Gold') as template_name,
      count(*)::int as invitations_count,
      coalesce(sum(i.views), 0)::bigint as views_count,
      coalesce(sum(r.rsvp_count), 0)::bigint as rsvps_count,
      coalesce(sum(r.attending_count), 0)::bigint as attending_count
    from public.invitations i
    left join rsvps_per_inv r on r.invitation_id = i.id
    group by 1
  ),
  plan_agg as (
    select
      lower(coalesce(nullif(plan, ''), 'starter')) as plan_name,
      count(*)::int as plan_count
    from public.invitations
    group by 1
  ),
  place_agg as (
    select
      kv.key as place_name,
      sum(case when kv.value ~ '^[0-9]+$' then kv.value::bigint else 0 end)::bigint as place_views
    from public.invitations i,
    lateral jsonb_each_text(coalesce(i.views_by_place, '{}'::jsonb)) as kv(key, value)
    group by kv.key
  )
  select jsonb_build_object(
    'totalInvitations', (select total_invitations from inv_stats),
    'activeCount', (select active_count from inv_stats),
    'expiredCount', (select expired_count from inv_stats),
    'totalViews', (select total_views from inv_stats),
    'totalRsvps', (select total_rsvps from rsvp_stats),
    'attendingRsvps', (select attending_rsvps from rsvp_stats),
    'declinedRsvps', (select declined_rsvps from rsvp_stats),
    'maybeRsvps', (select maybe_rsvps from rsvp_stats),
    'templateBreakdown', coalesce((select jsonb_object_agg(template_name, invitations_count) from template_agg), '{}'::jsonb),
    'planBreakdown', coalesce((select jsonb_object_agg(plan_name, plan_count) from plan_agg), '{}'::jsonb),
    'globalPlaces', coalesce((select jsonb_object_agg(place_name, place_views) from place_agg), '{}'::jsonb),
    'conversionByTemplate', coalesce((
      select jsonb_object_agg(
        template_name,
        jsonb_build_object(
          'invitations', invitations_count,
          'views', views_count,
          'rsvps', rsvps_count,
          'attending', attending_count,
          'viewToRsvpRate', case when views_count > 0 then round((rsvps_count::numeric / views_count::numeric) * 100, 1) else 0 end
        )
      ) from template_agg
    ), '{}'::jsonb)
  );
$$;

revoke all on function public.get_admin_overview_metrics() from public, anon, authenticated;
grant execute on function public.get_admin_overview_metrics() to service_role;

-- Key-value settings store (e.g. ad_settings)
create table if not exists public.app_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.app_settings enable row level security;
revoke all on public.app_settings from anon, authenticated;
grant all on public.app_settings to service_role;

-- Atomic view & place-counter increment RPC to prevent lost updates under concurrency
create or replace function public.increment_invitation_views(p_slug text, p_place text default 'India')
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_place text := coalesce(nullif(trim(p_place), ''), 'India');
begin
  update public.invitations
  set
    views = coalesce(views, 0) + 1,
    views_by_place = jsonb_set(
      coalesce(views_by_place, '{}'::jsonb),
      array[v_place],
      to_jsonb(coalesce((views_by_place->>v_place)::int, 0) + 1),
      true
    )
  where slug = lower(trim(p_slug));
end;
$$;

revoke all on function public.increment_invitation_views(text, text) from public;
grant execute on function public.increment_invitation_views(text, text) to service_role;
