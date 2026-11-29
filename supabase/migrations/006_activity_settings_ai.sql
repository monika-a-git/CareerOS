-- =====================================================================
-- 006: Activity feed, triggers, user settings, AI rate-limit log
-- Depends on: 003, 005
-- =====================================================================
-- ---------------------------------------------------------------------
-- ACTIVITY FEED + SETTINGS + AI RATE LIMIT
-- ---------------------------------------------------------------------
create table if not exists public.activity_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null,       -- assessment_completed, task_completed, submission_evaluated, booking_accepted ...
  title text not null,
  detail text, ref_type text, ref_id uuid,
  created_at timestamptz not null default now()
);
create index if not exists idx_activity_user on public.activity_events(user_id, created_at desc);
alter table public.activity_events enable row level security;
drop policy if exists activity_owner_read on public.activity_events;
create policy activity_owner_read on public.activity_events for select using (user_id = auth.uid());
drop policy if exists activity_owner_insert on public.activity_events;
create policy activity_owner_insert on public.activity_events for insert with check (user_id = auth.uid());

drop trigger if exists trg_app_event on public.applications;
create trigger trg_app_event after insert or update on public.applications
  for each row execute function public.log_application_event();

create or replace function public.log_booking_activity() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into public.activity_events(user_id, kind, title, ref_type, ref_id)
    values (new.student_id, 'booking_' || new.status, 'Mentor session ' || new.status, 'booking', new.id);
    insert into public.activity_events(user_id, kind, title, ref_type, ref_id)
    values (new.mentor_id, 'booking_' || new.status, 'Session request ' || new.status, 'booking', new.id);
  end if;
  return new;
end $$;
drop trigger if exists trg_booking_activity on public.mentor_bookings;
create trigger trg_booking_activity after insert or update on public.mentor_bookings
  for each row execute function public.log_booking_activity();

create table if not exists public.user_settings (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  notify_email_bookings boolean not null default true,
  notify_email_reminders boolean not null default true,
  notify_product_updates boolean not null default false,
  profile_visibility text not null default 'members' check (profile_visibility in ('members','private')),
  share_progress_with_mentors boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.user_settings enable row level security;
drop policy if exists settings_owner on public.user_settings;
create policy settings_owner on public.user_settings for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create table if not exists public.ai_request_log (   -- server-only: RLS on, no policies
  id bigint generated always as identity primary key,
  user_id uuid not null, task text not null, ok boolean,
  created_at timestamptz not null default now()
);
create index if not exists idx_ai_log on public.ai_request_log(user_id, created_at desc);
alter table public.ai_request_log enable row level security;

