-- =====================================================================
-- 004: Career Proof Lab (skill_evidence, challenges, submissions, evaluations, storage, mentor_student_view)
-- Depends on: 003
-- =====================================================================
-- ---------------------------------------------------------------------
-- SKILL EVIDENCE: three separate evidence types, strict provenance
-- ---------------------------------------------------------------------
create table if not exists public.skill_evidence (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  skill text not null check (char_length(skill) between 1 and 80),
  evidence_type text not null check (evidence_type in ('self_reported','assessment_verified','project_evidenced')),
  level smallint not null check (level between 0 and 100),
  assessment_result_id uuid,                 -- required for assessment_verified
  evaluation_id uuid,                        -- required for project_evidenced (set below)
  note text,
  created_at timestamptz not null default now(),
  constraint evidence_provenance check (
    (evidence_type = 'self_reported') or
    (evidence_type = 'assessment_verified' and assessment_result_id is not null) or
    (evidence_type = 'project_evidenced'   and evaluation_id is not null))
);
create index if not exists idx_skill_evidence_student on public.skill_evidence(student_id, skill);
alter table public.skill_evidence enable row level security;
drop policy if exists evidence_owner_read on public.skill_evidence;
create policy evidence_owner_read on public.skill_evidence for select using (student_id = auth.uid());
-- students may only self-report; verified/project evidence is written server-side
drop policy if exists evidence_self_write on public.skill_evidence;
create policy evidence_self_write on public.skill_evidence for insert
  with check (student_id = auth.uid() and evidence_type = 'self_reported');
drop policy if exists evidence_self_delete on public.skill_evidence;
create policy evidence_self_delete on public.skill_evidence for delete
  using (student_id = auth.uid() and evidence_type = 'self_reported');

-- ---------------------------------------------------------------------
-- CAREER PROOF LAB
-- ---------------------------------------------------------------------
create table if not exists public.proof_challenges (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  category text not null check (category in ('coding','data_analysis','ml','ai','web_development','ui_ux','cloud','cybersecurity','problem_solving')),
  title text not null check (char_length(title) between 3 and 200),
  problem text not null,
  context text,
  objectives jsonb not null default '[]',
  skills text[] not null default '{}',
  difficulty text not null check (difficulty in ('beginner','intermediate','advanced')),
  estimated_minutes integer check (estimated_minutes between 10 and 2400),
  deliverables jsonb not null default '[]',
  rubric jsonb not null default '[]',            -- [{criterion, weight, description}]
  submission_instructions text,
  resources jsonb not null default '[]',         -- [{title, url?, verified:boolean}]
  source text not null check (source in ('ai','demo','template')),
  status text not null default 'recommended' check (status in ('recommended','active','submitted','evaluated','abandoned')),
  progress_percent smallint not null default 0 check (progress_percent between 0 and 100),
  notes text,
  roadmap_task_id uuid,       -- launched from; opening NEVER completes the task
  milestone_id uuid,
  started_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_challenges_student on public.proof_challenges(student_id, status);
drop trigger if exists trg_challenges_updated on public.proof_challenges;
create trigger trg_challenges_updated before update on public.proof_challenges
  for each row execute function public.touch_updated_at_v3();
alter table public.proof_challenges enable row level security;
drop policy if exists challenges_owner on public.proof_challenges;
create policy challenges_owner on public.proof_challenges for all
  using (student_id = auth.uid()) with check (student_id = auth.uid());

create table if not exists public.challenge_requirements (
  id uuid primary key default gen_random_uuid(),
  challenge_id uuid not null references public.proof_challenges(id) on delete cascade,
  position smallint not null default 0,
  text text not null,
  is_mandatory boolean not null default true
);
create index if not exists idx_req_challenge on public.challenge_requirements(challenge_id);
alter table public.challenge_requirements enable row level security;
drop policy if exists req_owner on public.challenge_requirements;
create policy req_owner on public.challenge_requirements for all
  using (exists (select 1 from public.proof_challenges c where c.id = challenge_id and c.student_id = auth.uid()))
  with check (exists (select 1 from public.proof_challenges c where c.id = challenge_id and c.student_id = auth.uid()));

create table if not exists public.challenge_submissions (
  id uuid primary key default gen_random_uuid(),
  challenge_id uuid not null references public.proof_challenges(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  attempt_no integer not null default 1,
  status text not null default 'draft' check (status in ('draft','submitted','evaluating','evaluated','failed')),
  explanation text check (char_length(explanation) <= 10000),
  submitted_at timestamptz,
  created_at timestamptz not null default now(),
  unique (challenge_id, attempt_no)
);
create index if not exists idx_subs_student on public.challenge_submissions(student_id, created_at desc);
alter table public.challenge_submissions enable row level security;
drop policy if exists subs_owner on public.challenge_submissions;
create policy subs_owner on public.challenge_submissions for all
  using (student_id = auth.uid())
  with check (student_id = auth.uid()
    and exists (select 1 from public.proof_challenges c where c.id = challenge_id and c.student_id = auth.uid()));

create table if not exists public.submission_evidence (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.challenge_submissions(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('url','text','code','file')),
  label text,
  url text check (url is null or url ~* '^https?://'),
  content text check (char_length(content) <= 60000),
  file_path text,                 -- storage path in bucket proof-evidence: {uid}/{submission}/{file}
  mime_type text, size_bytes integer check (size_bytes is null or size_bytes <= 10485760),
  content_retrieved boolean not null default false,  -- TRUE only if the server really read the content
  created_at timestamptz not null default now(),
  check ((kind='url' and url is not null) or (kind in ('text','code') and content is not null)
         or (kind='file' and file_path is not null))
);
create index if not exists idx_evidence_sub on public.submission_evidence(submission_id);
alter table public.submission_evidence enable row level security;
drop policy if exists evid_owner on public.submission_evidence;
create policy evid_owner on public.submission_evidence for all
  using (student_id = auth.uid())
  with check (student_id = auth.uid()
    and (file_path is null or file_path like auth.uid()::text || '/%')
    and content_retrieved = false);   -- clients can never assert "retrieved"

create table if not exists public.submission_evaluations (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.challenge_submissions(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  source text not null check (source in ('ai','demo','mentor')),
  model text,
  overall_score smallint not null check (overall_score between 0 and 100),
  summary text not null,
  strengths jsonb not null default '[]',
  weaknesses jsonb not null default '[]',
  missing_requirements jsonb not null default '[]',
  improvements jsonb not null default '[]',
  next_steps jsonb not null default '[]',
  content_basis jsonb not null default '{}',   -- what was actually inspected vs. not
  disclaimer text not null default 'AI feedback is guidance, not certification.',
  created_at timestamptz not null default now()
);
create index if not exists idx_eval_sub on public.submission_evaluations(submission_id);
alter table public.submission_evaluations enable row level security;
drop policy if exists eval_owner_read on public.submission_evaluations;
create policy eval_owner_read on public.submission_evaluations for select using (student_id = auth.uid());
-- no insert/update policy: only the server (service role) writes evaluations.

create table if not exists public.evaluation_criteria (
  id uuid primary key default gen_random_uuid(),
  evaluation_id uuid not null references public.submission_evaluations(id) on delete cascade,
  criterion text not null,
  score smallint not null check (score >= 0),
  max_score smallint not null default 100 check (max_score > 0),
  feedback text,
  applicable boolean not null default true,
  check (score <= max_score)
);
create index if not exists idx_crit_eval on public.evaluation_criteria(evaluation_id);
alter table public.evaluation_criteria enable row level security;
drop policy if exists crit_owner_read on public.evaluation_criteria;
create policy crit_owner_read on public.evaluation_criteria for select
  using (exists (select 1 from public.submission_evaluations e where e.id = evaluation_id and e.student_id = auth.uid()));

alter table public.skill_evidence
  drop constraint if exists skill_evidence_eval_fk,
  add constraint skill_evidence_eval_fk foreign key (evaluation_id)
    references public.submission_evaluations(id) on delete set null;

-- mentors can see a student's evidence only for bookings where the student consented
create or replace function public.mentor_student_view(p_student uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare ok boolean;
begin
  select exists (select 1 from public.mentor_bookings b
    where b.mentor_id = auth.uid() and b.student_id = p_student
      and b.status in ('pending','accepted','completed')) into ok;
  if not ok then raise exception 'No booking relationship with this student'; end if;
  return jsonb_build_object(
    'profile', (select to_jsonb(p) - 'email' - 'phone' from public.profiles p where p.id = p_student),
    'shared', exists (select 1 from public.mentor_bookings b where b.mentor_id = auth.uid()
                      and b.student_id = p_student and b.share_profile),
    'skills', coalesce((select jsonb_agg(jsonb_build_object('skill', skill, 'type', evidence_type, 'level', level))
        from public.skill_evidence e where e.student_id = p_student
         and exists (select 1 from public.mentor_bookings b where b.mentor_id = auth.uid()
                     and b.student_id = p_student and b.share_profile)), '[]'::jsonb));
end $$;
grant execute on function public.mentor_student_view to authenticated;

-- ---------------------------------------------------------------------
-- STORAGE: private evidence bucket, owner-scoped, size + mime restricted
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('proof-evidence','proof-evidence', false, 10485760,
  array['application/pdf','text/plain','text/markdown','text/csv','application/json','image/png','image/jpeg',
        'application/zip','application/x-ipynb+json'])
on conflict (id) do update set file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types, public = false;

drop policy if exists "evidence_rw_own" on storage.objects;
create policy "evidence_rw_own" on storage.objects for all
  using (bucket_id = 'proof-evidence' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'proof-evidence' and (storage.foldername(name))[1] = auth.uid()::text);
