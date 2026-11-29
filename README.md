# CareerOS
# CareerOS
### Discover your path. Develop your skills. Prove your potential.

CareerOS is an AI-powered career development platform that helps students discover suitable career paths, assess skills, build personalized roadmaps, connect with mentors, demonstrate practical skills and explore job/internship opportunities.

It integrates career intelligence, adaptive learning, mentorship, project-based skill evaluation and opportunity tracking into one connected ecosystem.

Screen Recording link:-https://apc01.safelinks.protection.outlook.com/?url=https%3A%2F%2Fdrive.google.com%2Fdrive%2Ffolders%2F1LlIetsEVQpnozdYbW1zSPgI9991hYy1N&data=05%7C02%7Cmonikagcit124%40gst.sies.edu.in%7Ca3cea5b4a0904057065a08df4e26bacc%7C405ddc34d66046e5b52dbfd0be156bb5%7C0%7C0%7C639315600380149623%7CUnknown%7CTWFpbGZsb3d8eyJFbXB0eU1hcGkiOnRydWUsIlYiOiIwLjAuMDAwMCIsIlAiOiJXaW4zMiIsIkFOIjoiTWFpbCIsIldUIjoyfQ%3D%3D%7C0%7C%7C%7C&sdata=5U3PaIoqusVZs%2FmGtg8sKDbJGug6kVTnycdpm%2FWZaPw%3D&reserved=0

## Features

### 1. Career Intelligence
- AI-assisted career discovery and explainable recommendations.
- Career compatibility scores and role comparison.
- Adaptive career-specific assessments with scoring, feedback and retakes.
- Skill-gap analysis using self-reported, assessment-verified and project-evidenced skills.
- Job description analysis, skill extraction and match scoring.

### 2. AI Career Roadmap
- Personalized career roadmaps with phases, weekly plans, tasks and milestones.
- Interactive timelines and task tracking.
- Notes, evidence attachments and skill coverage visualization.
- Adaptive roadmap updates based on assessments, skill gaps, job descriptions, availability and mentor feedback.

### 3. MentorMatch
- Mentor discovery and filtering by domain, skills, experience, topics, pricing and availability.
- AI-powered mentor recommendations with match explanations.
- Detailed mentor profiles and portfolio links.
- Booking requests, session management and availability tracking.
- Student and mentor dashboards with booking statuses, notes and session management.

### 4. Career Proof Lab
- Career-relevant challenges across coding, AI/ML, data analysis, web development, UI/UX, cloud, cybersecurity and problem-solving.
- AI-generated personalized challenges with requirements, deliverables and rubrics.
- Project submissions through links, text, code and supported files.
- AI-assisted evaluation with scores, feedback, strengths, weaknesses and improvements.
- Submission history, retries and evidence-backed skill tracking.
- Roadmap-linked challenges and submissions.

### 5. Opportunity Hub
- Job and internship discovery with filters.
- Personalized opportunity matching using profile, skills, assessments, roadmap and projects.
- Matched/missing skills and transparent match explanations.
- Opportunity details and original application links.
- Application tracker with statuses, notes, deadlines, interview dates and Kanban/list views.
- Clearly labelled demo data and user-submitted opportunities.

### 6. Career Progress Dashboard
- Personalized career overview and readiness estimate.
- Roadmap and weekly progress.
- Skills, projects and portfolio evidence.
- Mentorship sessions and requests.
- Saved opportunities, applications, interviews and offers.
- Activity timeline across modules.
- Dynamic next-best-action recommendations based on actual progress.

## Tech Stack

| Technology | Purpose |
|---|---|
| React | Frontend |
| TypeScript | Type safety |
| Vite | Development and build tooling |
| Tailwind CSS | Styling |
| shadcn/ui | UI components |
| Recharts | Visualizations |
| Supabase Auth | Authentication |
| PostgreSQL | Database |
| Supabase RLS | Access control |
| Supabase Edge Functions | Backend AI workflows |

## Architecture

CareerOS connects its modules through shared user profiles, skill evidence, roadmap progress, submissions, mentorship and opportunity data.

```text
Profile
   ↓
Career Intelligence & Assessment
   ↓
Skill-Gap Analysis
   ↓
AI Career Roadmap
   ↓
MentorMatch ↔ Career Proof Lab
   ↓
Opportunity Hub
   ↓
Career Progress Dashboard
```

## Project Structure

```text
CareerOS/
├── src/
│   ├── components/
│   ├── contexts/
│   ├── lib/
│   ├── pages/
│   ├── services/
│   ├── types/
│   └── main.tsx
├── supabase/
│   ├── functions/
│   └── migrations/
├── .env.example
├── package.json
└── README.md
```

## Setup & Installation

**Prerequisites:** Node.js, npm, Git and a Supabase account.

**1. Clone the repository**

```bash
git clone https://github.com/monika-a-git/CareerOS.git
cd CareerOS
```

**2. Install dependencies**

```bash
npm install
```

**3. Configure environment variables**

Create a `.env` file in the project root:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_public_key
```

**4. Configure Supabase**

- Create a Supabase project.
- Configure authentication and database.
- Run SQL migrations from `supabase/migrations/` in order.
- Verify RLS policies and permissions.

**5. Start the development server**

```bash
npm run dev
```

**6. Production build**

```bash
npm run build
```

## Security & Data Integrity

- Supabase authentication and protected routes.
- Student and mentor role-based experiences.
- PostgreSQL Row Level Security.
- Ownership-based access control.
- Secure environment configuration.
- Protected AI workflows.
- Separate self-reported, assessment-verified and project-evidenced skills.
- Evaluations provide feedback, not certification.

## Demo Mode

CareerOS supports Demo Mode when Supabase credentials are unavailable. Demo behavior and persistence may differ from backend-connected functionality. Demo data is not live opportunity data or verified skill evidence.

## Limitations

- AI features depend on configured models and infrastructure.
- External URL extraction may be restricted.
- Opportunity sources depend on configured integrations or user submissions.
- AI evaluation is not formal certification.
- Payment processing is not included unless separately configured.

## Demo Flow

1. Signup and onboarding.
2. Career discovery and assessment.
3. Skill-gap analysis and roadmap.
4. Mentor discovery and booking.
5. Challenge generation and project evaluation.
6. Opportunity matching and application tracking.
7. Career progress dashboard.

## Author

**Monika Choudhary**  
Information Technology Undergraduate | AI/ML & Software Development

---

**CareerOS — Discover your path. Develop your skills. Prove your potential.**