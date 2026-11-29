-- =====================================================================
-- 003: MentorMatch (availability, bookings, reviews, notes)
-- Depends on: 001/002 (profiles with role column)
-- =====================================================================
-- =====================================================================
-- 003: MentorMatch, Career Proof Lab, Opportunity Hub, Activity, Settings
-- ASSUMPTIONS (from 001/002): public.profiles(id uuid pk -> auth.users, role text
-- in ('student','mentor')), public.mentor_profiles, public.mentor_availability exist.
-- Everything here is idempotent (IF NOT EXISTS / DROP POLICY IF EXISTS).
-- =====================================================================
create extension if not exists btree_gist;

create or replace function public.touch_updated_at_v3() returns trigger
language plpgsql as $$ begin new.updated_at = now(); return new; end $$;

create or replace function public.current_role_v3() returns text
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid()
$$;

-- ---------------------------------------------------------------------
-- MENTOR AVAILABILITY (exists in 001: extend, don't recreate)
-- ---------------------------------------------------------------------
create table if not exists public.mentor_availability (
  id uuid primary key default gen_random_uuid(),
  mentor_id uuid not null references public.profiles(id) on delete cascade,
  day_of_week smallint not null check (day_of_week between 0 and 6),
  start_time time not null,
  end_time time not null,
  created_at timestamptz not null default now()
);
alter table public.mentor_availability
  add column if not exists timezone text not null default 'UTC',
  add column if not exists slot_minutes smallint not null default 60 check (slot_minutes in (30,45,60,90)),
  add column if not exists is_active boolean not null default true,
  add column if not exists updated_at timestamptz not null default now();
create index if not exists idx_mentor_avail_mentor on public.mentor_availability(mentor_id);

-- ---------------------------------------------------------------------
-- MENTOR BOOKINGS (conflict prevention enforced by the database)
-- ---------------------------------------------------------------------
create table if not exists public.mentor_bookings (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  mentor_id  uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending'
    check (status in ('pending','accepted','declined','cancelled','completed')),
  session_type text not null default 'career_guidance'
    check (session_type in ('career_guidance','mock_interview','resume_review','project_review','technical_help','other')),
  objectives text not null check (char_length(objectives) between 10 and 2000),
  start_at timestamptz not null,
  end_at   timestamptz not null,
  is_paid boolean not null default false,
  price_cents integer not null default 0 check (price_cents >= 0),
  currency text not null default 'INR',
  payment_status text not null default 'not_required'
    check (payment_status in ('not_required','not_implemented')),   -- no payment infra: never 'paid'
  share_profile boolean not null default false,   -- student consent for mentor to see skills/goals
  meeting_link text,
  decline_reason text,
  cancel_reason text,
  roadmap_task_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_at > start_at),
  check (student_id <> mentor_id),
  -- a mentor cannot be double booked; neither can a student
  constraint no_mentor_overlap exclude using gist
    (mentor_id with =, tstzrange(start_at, end_at) with &&) where (status in ('pending','accepted')),
  constraint no_student_overlap exclude using gist
    (student_id with =, tstzrange(start_at, end_at) with &&) where (status in ('pending','accepted'))
);
create index if not exists idx_bookings_student on public.mentor_bookings(student_id, start_at);
create index if not exists idx_bookings_mentor  on public.mentor_bookings(mentor_id, status, start_at);
drop trigger if exists trg_bookings_updated on public.mentor_bookings;
create trigger trg_bookings_updated before update on public.mentor_bookings
  for each row execute function public.touch_updated_at_v3();

-- legal status transitions + who may perform them
create or replace function public.enforce_booking_transition() returns trigger
language plpgsql security definer set search_path = public as $$
declare actor uuid := auth.uid();
begin
  if tg_op = 'UPDATE' and new.status is distinct from old.status then
    if actor is null then return new; end if;  -- service role
    if old.status = 'pending' and new.status in ('accepted','declined') and actor = old.mentor_id then null;
    elsif old.status in ('pending','accepted') and new.status = 'cancelled'
          and actor in (old.student_id, old.mentor_id) then null;
    elsif old.status = 'accepted' and new.status = 'completed' and actor = old.mentor_id then null;
    else raise exception 'Illegal booking transition % -> % for this user', old.status, new.status;
    end if;
  end if;
  -- immutable core fields
  if tg_op = 'UPDATE' and actor is not null and (
     new.student_id <> old.student_id or new.mentor_id <> old.mentor_id or
     new.start_at <> old.start_at or new.end_at <> old.end_at or
     new.price_cents <> old.price_cents or new.is_paid <> old.is_paid) then
    raise exception 'Booking core fields are immutable';
  end if;
  return new;
end $$;
drop trigger if exists trg_booking_transition on public.mentor_bookings;
create trigger trg_booking_transition before update on public.mentor_bookings
  for each row execute function public.enforce_booking_transition();

alter table public.mentor_bookings enable row level security;
drop policy if exists bookings_select on public.mentor_bookings;
create policy bookings_select on public.mentor_bookings for select
  using (auth.uid() in (student_id, mentor_id));
drop policy if exists bookings_update on public.mentor_bookings;
create policy bookings_update on public.mentor_bookings for update
  using (auth.uid() in (student_id, mentor_id));
-- NO insert policy: students book through request_booking() so rules can't be bypassed.

-- atomic, validated booking request
create or replace function public.request_booking(
  p_mentor uuid, p_start timestamptz, p_end timestamptz,
  p_session_type text, p_objectives text, p_share_profile boolean default false,
  p_roadmap_task uuid default null
) returns public.mentor_bookings
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid(); mp record; b public.mentor_bookings; local_start timestamp;
  dow smallint; ok boolean;
begin
  if me is null then raise exception 'Not authenticated'; end if;
  if public.current_role_v3() <> 'student' then raise exception 'Only students can book'; end if;
  if not exists (select 1 from public.profiles where id = p_mentor and role = 'mentor') then
    raise exception 'Mentor not found'; end if;
  if p_start <= now() + interval '1 hour' then raise exception 'Slot must start at least 1 hour from now'; end if;
  if p_end <= p_start or p_end - p_start > interval '3 hours' then raise exception 'Invalid slot length'; end if;

  -- slot must sit inside one of the mentor's active availability windows
  select exists (
    select 1 from public.mentor_availability a
    where a.mentor_id = p_mentor and a.is_active
      and a.day_of_week = extract(dow from (p_start at time zone a.timezone))::smallint
      and (p_start at time zone a.timezone)::time >= a.start_time
      and (p_end   at time zone a.timezone)::time <= a.end_time
  ) into ok;
  if not ok then raise exception 'Requested time is outside the mentor''s availability'; end if;

  begin
    insert into public.mentor_bookings
      (student_id, mentor_id, session_type, objectives, start_at, end_at,
       is_paid, price_cents, payment_status, share_profile, roadmap_task_id)
    values (me, p_mentor, p_session_type, p_objectives, p_start, p_end,
       false, 0, 'not_required', coalesce(p_share_profile,false), p_roadmap_task)
    returning * into b;
  exception when exclusion_violation then
    raise exception 'That slot was just taken. Please choose another time.' using errcode = 'P0001';
  end;
  return b;
end $$;
-- NOTE: paid sessions: price is *displayed* from mentor_profiles; no payment is collected (no infra).
revoke all on function public.request_booking from public;
grant execute on function public.request_booking to authenticated;

-- ---------------------------------------------------------------------
-- MENTOR REVIEWS (only the student of a COMPLETED booking, once)
-- ---------------------------------------------------------------------
create table if not exists public.mentor_reviews (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.mentor_bookings(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  mentor_id  uuid not null references public.profiles(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  comment text check (char_length(comment) <= 1500),
  created_at timestamptz not null default now()
);
create index if not exists idx_reviews_mentor on public.mentor_reviews(mentor_id);
create or replace function public.validate_review() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.mentor_bookings b where b.id = new.booking_id
      and b.status = 'completed' and b.student_id = new.student_id and b.mentor_id = new.mentor_id) then
    raise exception 'Reviews require a completed booking by the reviewing student';
  end if;
  return new;
end $$;
drop trigger if exists trg_validate_review on public.mentor_reviews;
create trigger trg_validate_review before insert on public.mentor_reviews
  for each row execute function public.validate_review();
alter table public.mentor_reviews enable row level security;
drop policy if exists reviews_read on public.mentor_reviews;
create policy reviews_read on public.mentor_reviews for select using (auth.uid() is not null);
drop policy if exists reviews_insert on public.mentor_reviews;
create policy reviews_insert on public.mentor_reviews for insert with check (student_id = auth.uid());

-- real ratings only: computed from reviews, never stored/seeded
create or replace view public.mentor_rating_summary with (security_invoker = false) as
  select mentor_id, count(*)::int as review_count, round(avg(rating)::numeric, 2) as avg_rating
  from public.mentor_reviews group by mentor_id;
grant select on public.mentor_rating_summary to authenticated;

-- ---------------------------------------------------------------------
-- MENTOR SESSION NOTES
-- ---------------------------------------------------------------------
create table if not exists public.mentor_session_notes (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.mentor_bookings(id) on delete cascade,
  mentor_id uuid not null references public.profiles(id) on delete cascade,
  note text not null check (char_length(note) between 1 and 5000),
  visibility text not null default 'private' check (visibility in ('private','shared_with_student')),
  created_at timestamptz not null default now()
);
create index if not exists idx_notes_booking on public.mentor_session_notes(booking_id);
alter table public.mentor_session_notes enable row level security;
drop policy if exists notes_mentor on public.mentor_session_notes;
create policy notes_mentor on public.mentor_session_notes for all
  using (mentor_id = auth.uid()) with check (mentor_id = auth.uid()
    and exists (select 1 from public.mentor_bookings b where b.id = booking_id and b.mentor_id = auth.uid()));
drop policy if exists notes_student_read on public.mentor_session_notes;
create policy notes_student_read on public.mentor_session_notes for select
  using (visibility = 'shared_with_student'
    and exists (select 1 from public.mentor_bookings b where b.id = booking_id and b.student_id = auth.uid()));

-- availability + public mentor reads
alter table public.mentor_availability enable row level security;
drop policy if exists avail_read on public.mentor_availability;
create policy avail_read on public.mentor_availability for select using (auth.uid() is not null);
drop policy if exists avail_write on public.mentor_availability;
create policy avail_write on public.mentor_availability for all
  using (mentor_id = auth.uid()) with check (mentor_id = auth.uid() and public.current_role_v3() = 'mentor');

-- Booked time ranges are needed by students to hide taken slots, WITHOUT exposing who booked.
create or replace function public.mentor_busy_ranges(p_mentor uuid, p_from timestamptz, p_to timestamptz)
returns table(start_at timestamptz, end_at timestamptz)
language sql stable security definer set search_path = public as $$
  select start_at, end_at from public.mentor_bookings
  where mentor_id = p_mentor and status in ('pending','accepted')
    and start_at < p_to and end_at > p_from
$$;
grant execute on function public.mentor_busy_ranges to authenticated;

