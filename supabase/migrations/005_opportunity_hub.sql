-- =====================================================================
-- 005: Opportunity Hub (opportunities, applications, timeline)
-- Depends on: 003
-- =====================================================================
-- ---------------------------------------------------------------------
-- OPPORTUNITY HUB
-- ---------------------------------------------------------------------
create table if not exists public.opportunities (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references public.profiles(id) on delete cascade,  -- null = platform seed data
  source_type text not null check (source_type in ('seed_demo','manual','pasted','url_user','feed')),
  is_demo boolean not null default false,
  title text not null, company text not null, logo_url text,
  location text, work_mode text check (work_mode in ('remote','hybrid','onsite')),
  job_type text check (job_type in ('internship','full_time','part_time','contract','fellowship')),
  domain text, experience_level text check (experience_level in ('entry','junior','mid','senior')),
  skills_required text[] not null default '{}',
  skills_preferred text[] not null default '{}',
  description text, responsibilities jsonb not null default '[]', qualifications jsonb not null default '[]',
  posted_date date, posted_date_verified boolean not null default false,
  deadline date, deadline_verified boolean not null default false,
  apply_url text check (apply_url is null or apply_url ~* '^https?://'),
  apply_url_verified boolean not null default false,   -- true only when the user/source confirmed it
  created_at timestamptz not null default now(),
  check (source_type <> 'seed_demo' or is_demo = true)
);
create index if not exists idx_opps_owner on public.opportunities(owner_id);
create index if not exists idx_opps_filter on public.opportunities(job_type, work_mode, domain);
create index if not exists idx_opps_skills on public.opportunities using gin (skills_required);
alter table public.opportunities enable row level security;
drop policy if exists opps_read on public.opportunities;
create policy opps_read on public.opportunities for select
  using (owner_id is null or owner_id = auth.uid());
drop policy if exists opps_write on public.opportunities;
create policy opps_write on public.opportunities for all
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid() and is_demo = false and source_type <> 'seed_demo');

create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  opportunity_id uuid not null references public.opportunities(id) on delete cascade,
  status text not null default 'saved'
    check (status in ('saved','applied','screening','interview','assessment','rejected','offer','withdrawn')),
  applied_at date, interview_at timestamptz, deadline date, notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, opportunity_id)
);
create index if not exists idx_apps_student on public.applications(student_id, status);
drop trigger if exists trg_apps_updated on public.applications;
create trigger trg_apps_updated before update on public.applications
  for each row execute function public.touch_updated_at_v3();
alter table public.applications enable row level security;
drop policy if exists apps_owner on public.applications;
create policy apps_owner on public.applications for all
  using (student_id = auth.uid()) with check (student_id = auth.uid());

create table if not exists public.application_events (   -- timeline
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  from_status text, to_status text not null, note text,
  created_at timestamptz not null default now()
);
create index if not exists idx_appevents_app on public.application_events(application_id, created_at);
alter table public.application_events enable row level security;
drop policy if exists appev_owner_read on public.application_events;
create policy appev_owner_read on public.application_events for select using (student_id = auth.uid());

create or replace function public.log_application_event() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into public.application_events(application_id, student_id, from_status, to_status)
    values (new.id, new.student_id, case when tg_op='UPDATE' then old.status end, new.status);
    insert into public.activity_events(user_id, kind, title, ref_type, ref_id)
    values (new.student_id, 'application_' || new.status,
            case new.status when 'saved' then 'Saved an opportunity' else 'Application moved to ' || new.status end,
            'application', new.id);
  end if;
  return new;
end $$;

