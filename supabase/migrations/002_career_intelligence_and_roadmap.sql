-- CareerOS Module 1 & 2: Career Intelligence & AI Career Roadmap Schema

-- 1. CAREER RECOMMENDATIONS
CREATE TABLE IF NOT EXISTS public.career_recommendations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  career_title TEXT NOT NULL,
  description TEXT NOT NULL,
  compatibility_score NUMERIC(5,2) NOT NULL CHECK (compatibility_score >= 0 AND compatibility_score <= 100),
  explanation TEXT NOT NULL,
  required_skills TEXT[] NOT NULL DEFAULT '{}',
  existing_skills TEXT[] NOT NULL DEFAULT '{}',
  missing_skills TEXT[] NOT NULL DEFAULT '{}',
  responsibilities TEXT[] NOT NULL DEFAULT '{}',
  growth_opportunities TEXT,
  entry_level_roles TEXT[] NOT NULL DEFAULT '{}',
  is_target BOOLEAN NOT NULL DEFAULT FALSE,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_career_recommendations_profile_id ON public.career_recommendations(profile_id);

ALTER TABLE public.career_recommendations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage own career_recommendations" ON public.career_recommendations
  FOR ALL USING (auth.uid() = profile_id) WITH CHECK (auth.uid() = profile_id);

-- 2. CAREER ASSESSMENTS
CREATE TABLE IF NOT EXISTS public.career_assessments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  career_title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed')),
  duration_minutes INTEGER NOT NULL DEFAULT 15,
  total_questions INTEGER NOT NULL DEFAULT 0,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_career_assessments_profile_id ON public.career_assessments(profile_id);

ALTER TABLE public.career_assessments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage own career_assessments" ON public.career_assessments
  FOR ALL USING (auth.uid() = profile_id) WITH CHECK (auth.uid() = profile_id);

-- 3. ASSESSMENT QUESTIONS
CREATE TABLE IF NOT EXISTS public.assessment_questions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  assessment_id UUID NOT NULL REFERENCES public.career_assessments(id) ON DELETE CASCADE,
  question_index INTEGER NOT NULL,
  question_type TEXT NOT NULL CHECK (question_type IN ('mcq', 'conceptual', 'scenario', 'coding')),
  skill_tag TEXT NOT NULL,
  difficulty TEXT NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard')),
  prompt TEXT NOT NULL,
  options JSONB NOT NULL DEFAULT '[]'::jsonb,
  correct_answer TEXT NOT NULL,
  explanation TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_assessment_questions_assessment_id ON public.assessment_questions(assessment_id);

ALTER TABLE public.assessment_questions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage own assessment_questions" ON public.assessment_questions
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.career_assessments ca
      WHERE ca.id = assessment_id AND ca.profile_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.career_assessments ca
      WHERE ca.id = assessment_id AND ca.profile_id = auth.uid()
    )
  );

-- 4. ASSESSMENT ANSWERS
CREATE TABLE IF NOT EXISTS public.assessment_answers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  assessment_id UUID NOT NULL REFERENCES public.career_assessments(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES public.assessment_questions(id) ON DELETE CASCADE,
  profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  user_answer TEXT NOT NULL,
  is_correct BOOLEAN NOT NULL DEFAULT FALSE,
  score NUMERIC(5,2) NOT NULL DEFAULT 0,
  ai_feedback TEXT,
  answered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(assessment_id, question_id)
);

CREATE INDEX IF NOT EXISTS idx_assessment_answers_assessment_id ON public.assessment_answers(assessment_id);
CREATE INDEX IF NOT EXISTS idx_assessment_answers_profile_id ON public.assessment_answers(profile_id);

ALTER TABLE public.assessment_answers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage own assessment_answers" ON public.assessment_answers
  FOR ALL USING (auth.uid() = profile_id) WITH CHECK (auth.uid() = profile_id);

-- 5. ASSESSMENT RESULTS
CREATE TABLE IF NOT EXISTS public.assessment_results (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  assessment_id UUID NOT NULL UNIQUE REFERENCES public.career_assessments(id) ON DELETE CASCADE,
  profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  overall_score NUMERIC(5,2) NOT NULL,
  skill_scores JSONB NOT NULL DEFAULT '{}'::jsonb,
  strengths TEXT[] NOT NULL DEFAULT '{}',
  weaknesses TEXT[] NOT NULL DEFAULT '{}',
  summary TEXT NOT NULL DEFAULT '',
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_assessment_results_profile_id ON public.assessment_results(profile_id);

ALTER TABLE public.assessment_results ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage own assessment_results" ON public.assessment_results
  FOR ALL USING (auth.uid() = profile_id) WITH CHECK (auth.uid() = profile_id);

-- 6. SKILL GAP ANALYSES
CREATE TABLE IF NOT EXISTS public.skill_gap_analyses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  career_title TEXT NOT NULL,
  skill_name TEXT NOT NULL,
  current_level NUMERIC(5,2) NOT NULL DEFAULT 0,
  required_level NUMERIC(5,2) NOT NULL DEFAULT 80,
  gap_score NUMERIC(5,2) NOT NULL DEFAULT 0,
  priority TEXT NOT NULL CHECK (priority IN ('critical', 'high', 'medium', 'low')),
  source TEXT NOT NULL DEFAULT 'self_reported' CHECK (source IN ('self_reported', 'assessment_verified', 'project_evidenced')),
  learning_action TEXT NOT NULL DEFAULT '',
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_skill_gap_analyses_profile_id ON public.skill_gap_analyses(profile_id);

CREATE TRIGGER set_skill_gap_analyses_updated_at
  BEFORE UPDATE ON public.skill_gap_analyses
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.skill_gap_analyses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage own skill_gap_analyses" ON public.skill_gap_analyses
  FOR ALL USING (auth.uid() = profile_id) WITH CHECK (auth.uid() = profile_id);

-- 7. ANALYZED JOB DESCRIPTIONS
CREATE TABLE IF NOT EXISTS public.analyzed_job_descriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  company TEXT,
  job_title TEXT,
  source_url TEXT,
  raw_text TEXT NOT NULL,
  required_skills TEXT[] NOT NULL DEFAULT '{}',
  preferred_skills TEXT[] NOT NULL DEFAULT '{}',
  responsibilities TEXT[] NOT NULL DEFAULT '{}',
  qualifications TEXT[] NOT NULL DEFAULT '{}',
  match_estimate NUMERIC(5,2) NOT NULL DEFAULT 0,
  matched_skills TEXT[] NOT NULL DEFAULT '{}',
  missing_skills TEXT[] NOT NULL DEFAULT '{}',
  priorities JSONB NOT NULL DEFAULT '[]'::jsonb,
  recommended_actions TEXT[] NOT NULL DEFAULT '{}',
  roadmap_modifications JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_analyzed_jds_profile_id ON public.analyzed_job_descriptions(profile_id);

ALTER TABLE public.analyzed_job_descriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage own analyzed_job_descriptions" ON public.analyzed_job_descriptions
  FOR ALL USING (auth.uid() = profile_id) WITH CHECK (auth.uid() = profile_id);

-- 8. ROADMAPS
CREATE TABLE IF NOT EXISTS public.roadmaps (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  career_title TEXT NOT NULL,
  title TEXT NOT NULL,
  duration_weeks INTEGER NOT NULL DEFAULT 12,
  starting_level TEXT NOT NULL DEFAULT 'Beginner',
  readiness_estimate NUMERIC(5,2) NOT NULL DEFAULT 50,
  target_skills TEXT[] NOT NULL DEFAULT '{}',
  objectives TEXT[] NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
  adaptation_history JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_roadmaps_profile_id ON public.roadmaps(profile_id);

CREATE TRIGGER set_roadmaps_updated_at
  BEFORE UPDATE ON public.roadmaps
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.roadmaps ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage own roadmaps" ON public.roadmaps
  FOR ALL USING (auth.uid() = profile_id) WITH CHECK (auth.uid() = profile_id);

-- 9. ROADMAP PHASES
CREATE TABLE IF NOT EXISTS public.roadmap_phases (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  roadmap_id UUID NOT NULL REFERENCES public.roadmaps(id) ON DELETE CASCADE,
  phase_index INTEGER NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  objectives TEXT[] NOT NULL DEFAULT '{}',
  target_skills TEXT[] NOT NULL DEFAULT '{}',
  milestone_summary TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_roadmap_phases_roadmap_id ON public.roadmap_phases(roadmap_id);

ALTER TABLE public.roadmap_phases ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage own roadmap_phases" ON public.roadmap_phases
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.roadmaps r WHERE r.id = roadmap_id AND r.profile_id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.roadmaps r WHERE r.id = roadmap_id AND r.profile_id = auth.uid())
  );

-- 10. ROADMAP WEEKS
CREATE TABLE IF NOT EXISTS public.roadmap_weeks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  roadmap_id UUID NOT NULL REFERENCES public.roadmaps(id) ON DELETE CASCADE,
  phase_id UUID NOT NULL REFERENCES public.roadmap_phases(id) ON DELETE CASCADE,
  week_number INTEGER NOT NULL,
  theme TEXT NOT NULL,
  objectives TEXT[] NOT NULL DEFAULT '{}',
  skills TEXT[] NOT NULL DEFAULT '{}',
  checkpoint TEXT NOT NULL DEFAULT '',
  estimated_hours NUMERIC(4,1) NOT NULL DEFAULT 10,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_roadmap_weeks_roadmap_id ON public.roadmap_weeks(roadmap_id);

ALTER TABLE public.roadmap_weeks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage own roadmap_weeks" ON public.roadmap_weeks
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.roadmaps r WHERE r.id = roadmap_id AND r.profile_id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.roadmaps r WHERE r.id = roadmap_id AND r.profile_id = auth.uid())
  );

-- 11. ROADMAP TASKS
CREATE TABLE IF NOT EXISTS public.roadmap_tasks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  roadmap_id UUID NOT NULL REFERENCES public.roadmaps(id) ON DELETE CASCADE,
  week_id UUID NOT NULL REFERENCES public.roadmap_weeks(id) ON DELETE CASCADE,
  task_index INTEGER NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  task_type TEXT NOT NULL CHECK (task_type IN ('Learn', 'Practice', 'Build', 'Assess', 'Research', 'Apply')),
  duration_minutes INTEGER NOT NULL DEFAULT 60,
  difficulty TEXT NOT NULL CHECK (difficulty IN ('Beginner', 'Intermediate', 'Advanced')),
  resources JSONB NOT NULL DEFAULT '[]'::jsonb,
  completion_criteria TEXT NOT NULL DEFAULT '',
  due_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_roadmap_tasks_roadmap_id ON public.roadmap_tasks(roadmap_id);
CREATE INDEX IF NOT EXISTS idx_roadmap_tasks_week_id ON public.roadmap_tasks(week_id);

ALTER TABLE public.roadmap_tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage own roadmap_tasks" ON public.roadmap_tasks
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.roadmaps r WHERE r.id = roadmap_id AND r.profile_id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.roadmaps r WHERE r.id = roadmap_id AND r.profile_id = auth.uid())
  );

-- 12. ROADMAP MILESTONES
CREATE TABLE IF NOT EXISTS public.roadmap_milestones (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  roadmap_id UUID NOT NULL REFERENCES public.roadmaps(id) ON DELETE CASCADE,
  phase_id UUID REFERENCES public.roadmap_phases(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  target_week INTEGER NOT NULL DEFAULT 1,
  is_achieved BOOLEAN NOT NULL DEFAULT FALSE,
  achieved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_roadmap_milestones_roadmap_id ON public.roadmap_milestones(roadmap_id);

ALTER TABLE public.roadmap_milestones ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage own roadmap_milestones" ON public.roadmap_milestones
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.roadmaps r WHERE r.id = roadmap_id AND r.profile_id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.roadmaps r WHERE r.id = roadmap_id AND r.profile_id = auth.uid())
  );

-- 13. TASK PROGRESS
CREATE TABLE IF NOT EXISTS public.task_progress (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  task_id UUID NOT NULL REFERENCES public.roadmap_tasks(id) ON DELETE CASCADE,
  roadmap_id UUID NOT NULL REFERENCES public.roadmaps(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'skipped')),
  evidence_url TEXT,
  evidence_note TEXT,
  completed_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(profile_id, task_id)
);

CREATE INDEX IF NOT EXISTS idx_task_progress_profile_id ON public.task_progress(profile_id);
CREATE INDEX IF NOT EXISTS idx_task_progress_roadmap_id ON public.task_progress(roadmap_id);

CREATE TRIGGER set_task_progress_updated_at
  BEFORE UPDATE ON public.task_progress
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.task_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage own task_progress" ON public.task_progress
  FOR ALL USING (auth.uid() = profile_id) WITH CHECK (auth.uid() = profile_id);

-- 14. ROADMAP NOTES
CREATE TABLE IF NOT EXISTS public.roadmap_notes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  roadmap_id UUID NOT NULL REFERENCES public.roadmaps(id) ON DELETE CASCADE,
  week_id UUID REFERENCES public.roadmap_weeks(id) ON DELETE CASCADE,
  task_id UUID REFERENCES public.roadmap_tasks(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_roadmap_notes_profile_id ON public.roadmap_notes(profile_id);
CREATE INDEX IF NOT EXISTS idx_roadmap_notes_roadmap_id ON public.roadmap_notes(roadmap_id);

CREATE TRIGGER set_roadmap_notes_updated_at
  BEFORE UPDATE ON public.roadmap_notes
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.roadmap_notes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage own roadmap_notes" ON public.roadmap_notes
  FOR ALL USING (auth.uid() = profile_id) WITH CHECK (auth.uid() = profile_id);

