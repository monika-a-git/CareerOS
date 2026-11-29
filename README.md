# CareerOS

**Discover your path. Develop your skills. Prove your potential.**

CareerOS is an AI-powered career development SaaS platform built with React, TypeScript, Vite, Tailwind CSS, shadcn/ui, Recharts, and Supabase (Auth, PostgreSQL with RLS, Edge Functions).

## Implemented Modules

- **Landing Page & Auth**: Public marketing page, role-based Sign Up / Sign In / Forgot Password, protected routes, and Demo Mode fallback when Supabase credentials are not set.
- **Student & Mentor Onboarding**: Multi-step guided onboarding for Students (basic info, career interests, skills, links/experience, preferences) and Mentors (professional profile, expertise, links, session pricing & availability).
- **Module 1 — Career Intelligence (`/student/career-intelligence`)**:
  - **Career Discovery**: Explainable career recommendations, compatibility scores, side-by-side comparison (up to 3 roles), and target career selection.
  - **Adaptive Skill Assessment**: Timed career-specific MCQ, scenario, conceptual, and coding assessments with scoring, feedback, strengths/weaknesses, history, retakes, and `assessment_verified` skill updates.
  - **Skill-Gap Analysis**: Compares `self_reported`, `assessment_verified`, and `project_evidenced` skills against target role benchmarks with priority actions and Recharts visualization.
  - **Job Description Analyzer**: Paste JD text or attempt URL extraction (with graceful fallback), extract required/preferred skills, compute match %, and apply roadmap modifications.
- **Module 2 — AI Career Roadmap (`/student/roadmap`)**:
  - **Three-Level Hierarchy**: Overall Career Roadmap → Weekly Learning Roadmap → Individual Tasks & Milestones.
  - **Interactive Workspace**: Visual phase timeline, expandable weeks, task filters (`all`, `upcoming`, `overdue`, `completed`), persistent task progress, evidence attachment, notes, skill coverage chart, and unverified resource labeling.
  - **Adaptive Roadmap Engine**: Propose and accept modifications from assessments, analyzed JDs, availability changes, or mentor feedback while preserving completed progress.
- **Additional Student & Mentor Portals**: `StudentDashboard`, `MentorMatch`, `CareerProofLab`, `OpportunityHub`, `Progress`, `ProfilePage`, `MentorDashboard`, `MentorProfilePage`, `Requests`, `Sessions`, `Availability`, `Students`, and `Settings`.

## Database Schema

SQL migrations are located in `supabase/migrations/`:
1. `001_initial_schema.sql`: `profiles`, `student_profiles`, `mentor_profiles`, `skills`, `profile_skills`, `career_interests`, `projects`, `experience`, `certifications`, `mentor_availability`.
2. `002_career_intelligence_and_roadmap.sql`: `career_recommendations`, `career_assessments`, `assessment_questions`, `assessment_answers`, `assessment_results`, `skill_gap_analyses`, `analyzed_job_descriptions`, `roadmaps`, `roadmap_phases`, `roadmap_weeks`, `roadmap_tasks`, `roadmap_milestones`, `task_progress`, `roadmap_notes`.

All tables enforce UUID primary keys, foreign-key relationships, indexes, `updated_at` triggers, and Supabase Row Level Security (RLS).

## Setup Instructions

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Run locally (Demo Mode works out of the box)**:
   ```bash
   npm run dev
   ```
   Click **Sign in** → **Demo Student** or **Demo Mentor** to explore the full platform with local browser persistence.

3. **Connect Supabase & Live Gemini AI (Production)**:
   - Copy `.env.example` to `.env` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
   - Run the SQL migrations in `supabase/migrations/` in your Supabase SQL Editor (or `supabase db push`).
   - Deploy the AI Edge Function and set your Gemini API key securely on the server:
     ```bash
     supabase secrets set GEMINI_API_KEY=your_gemini_key GEMINI_MODEL=gemini-2.0-flash
     supabase functions deploy careeros-ai
     ```

