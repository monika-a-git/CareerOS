import { supabase, DEMO_MODE } from "@/lib/supabase"
import type { MentorMatchRecommendation } from "./aiSchemas"
import { createNotification } from "./notificationService"

export type MentorType =
  | "industry_professional"
  | "developer"
  | "ai_engineer"
  | "designer"
  | "final_year_student"
  | "experienced_peer"

export const MENTOR_TYPE_LABELS: Record<MentorType, string> = {
  industry_professional: "Industry Professional",
  developer: "Software Developer",
  ai_engineer: "AI Engineer",
  designer: "Product / UX Designer",
  final_year_student: "Final-Year Student",
  experienced_peer: "Experienced Peer",
}

export type BookingStatus = "Pending" | "Accepted" | "Declined" | "Cancelled" | "Completed"

export interface MentorAvailabilitySlot {
  id: string
  mentor_id: string
  day_of_week: number // 0=Sun..6=Sat
  start_time: string // "HH:MM"
  end_time: string // "HH:MM"
}

export interface MentorReview {
  id: string
  mentor_id: string
  student_id: string
  student_name: string
  booking_id: string | null
  rating: number
  comment: string
  session_topic: string | null
  created_at: string
}

export interface MentorDirectoryItem {
  id: string
  profile_id: string
  full_name: string
  avatar_url: string | null
  mentor_type: MentorType
  headline: string
  current_role: string
  company: string
  industry: string // Domain
  years_experience: number
  education: string
  bio: string
  linkedin_url: string | null
  github_url: string | null
  portfolio_url: string | null
  session_duration: number
  is_paid: boolean
  hourly_rate: number | null
  languages: string[]
  target_students: string[]
  expertise: string[]
  technologies: string[]
  mentoring_topics: string[]
  career_paths: string[]
  session_types: string[]
  availability: MentorAvailabilitySlot[]
  reviews: MentorReview[]
  rating_avg: number | null
  review_count: number
}

export interface BookingItem {
  id: string
  mentor_id: string
  mentor_name: string
  mentor_headline: string
  mentor_company: string
  student_id: string
  student_name: string
  student_college: string
  session_date: string // YYYY-MM-DD
  start_time: string // HH:MM
  end_time: string // HH:MM
  duration_minutes: number
  session_type: string
  objectives: string
  status: BookingStatus
  is_paid: boolean
  price_amount: number
  meeting_link: string | null
  mentor_notes: string | null
  student_notes: string | null
  decline_reason: string | null
  cancellation_reason: string | null
  cancelled_by: "student" | "mentor" | null
  completed_at: string | null
  created_at: string
  updated_at: string
}

export interface BookableSlot {
  start_time: string
  end_time: string
  isBooked: boolean
  bookedReason?: string
}

export interface PermittedStudentSummary {
  student_id: string
  full_name: string
  college: string
  degree: string
  branch: string
  academic_year: string
  target_career: string
  career_readiness: number
  skills: { name: string; level: number }[]
  roadmap_phase: string | null
  sessions_count: number
  completed_count: number
  pending_count: number
  last_session_date: string | null
  bookings: BookingItem[]
}

const STORAGE_KEYS = {
  mentors_override: "careeros_mentors_override_v1",
  availability_override: "careeros_mentor_availability_v1",
  bookings: "careeros_mentor_bookings_v1",
  reviews: "careeros_mentor_reviews_v1",
  ai_matches: "careeros_mentor_ai_matches_v1",
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function writeJson<T>(key: string, value: T) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // ignore quota errors
  }
}

function isUuid(id: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
}

export function formatLocalDate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${y}-${m}-${day}`
}

function todayPlusDays(days: number): string {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return formatLocalDate(d)
}

// ---------- SEEDED MENTOR CATALOG ----------
const SEED_MENTORS: Omit<MentorDirectoryItem, "reviews" | "rating_avg" | "review_count">[] = [
  {
    id: "demo-mentor-001",
    profile_id: "demo-mentor-001",
    full_name: "Ravi Kapoor",
    avatar_url: null,
    mentor_type: "ai_engineer",
    headline: "Senior ML & AI Systems Engineer helping students break into applied AI",
    current_role: "Senior ML Engineer",
    company: "Google",
    industry: "AI & Machine Learning",
    years_experience: 8,
    education: "M.Tech Computer Science, IIT Delhi",
    bio: "8 years at Google building large-scale ML pipelines, LLM evaluation harnesses, and recommendation engines. I mentor students on transitioning from coursework to production AI engineering.",
    linkedin_url: "https://linkedin.com/in/ravi-kapoor-ai",
    github_url: "https://github.com/ravikapoor-ml",
    portfolio_url: "https://ravikapoor.dev",
    session_duration: 60,
    is_paid: false,
    hourly_rate: null,
    languages: ["English", "Hindi"],
    target_students: ["3rd/4th Year Students", "Recent Graduates", "Career Switchers"],
    expertise: ["Machine Learning", "MLOps", "System Design", "Deep Learning", "Career Guidance"],
    technologies: ["Python", "PyTorch", "TensorFlow", "SQL", "Docker", "GCP"],
    mentoring_topics: ["Career Guidance", "Interview Prep", "Project Reviews", "Resume Review"],
    career_paths: ["AI/ML Engineer", "Machine Learning Engineer", "Data Scientist"],
    session_types: ["1:1 Career Guidance", "Project Review", "Mock Interview", "Resume & Portfolio Review"],
    availability: [
      { id: "av-rk-1", mentor_id: "demo-mentor-001", day_of_week: 2, start_time: "18:00", end_time: "20:00" },
      { id: "av-rk-2", mentor_id: "demo-mentor-001", day_of_week: 4, start_time: "18:00", end_time: "20:00" },
      { id: "av-rk-3", mentor_id: "demo-mentor-001", day_of_week: 6, start_time: "10:00", end_time: "13:00" },
    ],
  },
  {
    id: "mentor-meera-002",
    profile_id: "mentor-meera-002",
    full_name: "Meera Joshi",
    avatar_url: null,
    mentor_type: "industry_professional",
    headline: "Data Science Lead @ Flipkart · Analytics, Experimentation & Product DS",
    current_role: "Data Science Lead",
    company: "Flipkart",
    industry: "Data Science",
    years_experience: 6,
    education: "B.Tech & M.S. Quantitative Economics, ISI Kolkata",
    bio: "Led experimentation and pricing data science teams at Flipkart for 6 years. I help students master SQL, A/B testing, and storytelling with data.",
    linkedin_url: "https://linkedin.com/in/meera-joshi-ds",
    github_url: "https://github.com/meerajoshi-ds",
    portfolio_url: null,
    session_duration: 45,
    is_paid: true,
    hourly_rate: 1500,
    languages: ["English", "Marathi", "Hindi"],
    target_students: ["3rd/4th Year Students", "Recent Graduates"],
    expertise: ["Data Science", "Statistics", "A/B Testing", "Product Analytics", "EDA"],
    technologies: ["Python", "SQL", "Pandas", "Scikit-learn", "Tableau"],
    mentoring_topics: ["Career Guidance", "Interview Prep", "Case Study Prep", "Resume Review"],
    career_paths: ["Data Scientist", "Data Analyst", "Product Analyst"],
    session_types: ["1:1 Career Guidance", "Mock Interview", "Resume & Portfolio Review"],
    availability: [
      { id: "av-mj-1", mentor_id: "mentor-meera-002", day_of_week: 1, start_time: "19:00", end_time: "21:00" },
      { id: "av-mj-2", mentor_id: "mentor-meera-002", day_of_week: 3, start_time: "19:00", end_time: "21:00" },
      { id: "av-mj-3", mentor_id: "mentor-meera-002", day_of_week: 0, start_time: "11:00", end_time: "13:00" },
    ],
  },
  {
    id: "mentor-arjun-003",
    profile_id: "mentor-arjun-003",
    full_name: "Arjun Nair",
    avatar_url: null,
    mentor_type: "developer",
    headline: "Staff Software Engineer @ Microsoft · Distributed Systems & Full-Stack",
    current_role: "Staff Software Engineer",
    company: "Microsoft",
    industry: "Software Engineering",
    years_experience: 10,
    education: "B.Tech Computer Science, NIT Surathkal",
    bio: "Staff SWE at Microsoft Azure. Interviewed 200+ candidates across backend, frontend, and system design rounds. Practical feedback on architecture and DSA.",
    linkedin_url: "https://linkedin.com/in/arjun-nair-swe",
    github_url: "https://github.com/arjunnair",
    portfolio_url: "https://arjunnair.io",
    session_duration: 60,
    is_paid: true,
    hourly_rate: 2000,
    languages: ["English", "Malayalam"],
    target_students: ["3rd/4th Year Students", "Recent Graduates", "Career Switchers"],
    expertise: ["System Design", "Full Stack", "Distributed Systems", "Backend Architecture"],
    technologies: ["TypeScript", "React", "Node.js", "Go", "PostgreSQL", "Kubernetes"],
    mentoring_topics: ["Interview Prep", "System Design", "Resume Review", "Project Reviews"],
    career_paths: ["Full Stack Developer", "Backend Engineer", "Software Engineer"],
    session_types: ["Mock Interview", "Project Review", "Resume & Portfolio Review", "1:1 Career Guidance"],
    availability: [
      { id: "av-an-1", mentor_id: "mentor-arjun-003", day_of_week: 2, start_time: "20:00", end_time: "22:00" },
      { id: "av-an-2", mentor_id: "mentor-arjun-003", day_of_week: 5, start_time: "18:00", end_time: "20:00" },
    ],
  },
  {
    id: "mentor-divya-004",
    profile_id: "mentor-divya-004",
    full_name: "Divya Kumar",
    avatar_url: null,
    mentor_type: "designer",
    headline: "UI/UX Design Lead @ Razorpay · Design Systems & FinTech UX",
    current_role: "UI/UX Lead",
    company: "Razorpay",
    industry: "Design & UX",
    years_experience: 5,
    education: "M.Des Interaction Design, IDC IIT Bombay",
    bio: "Design Lead at Razorpay crafting high-trust checkout and merchant dashboards. I review portfolios, case studies, and run mock whiteboard design challenges.",
    linkedin_url: "https://linkedin.com/in/divya-kumar-ux",
    github_url: null,
    portfolio_url: "https://divyakumar.design",
    session_duration: 45,
    is_paid: false,
    hourly_rate: null,
    languages: ["English", "Tamil"],
    target_students: ["1st/2nd Year Students", "3rd/4th Year Students", "Career Switchers"],
    expertise: ["UI/UX Design", "Design Systems", "User Research", "Portfolio Storytelling"],
    technologies: ["Figma", "Framer", "HTML/CSS", "Prototyping"],
    mentoring_topics: ["Portfolio Review", "Design Critique", "Interview Prep", "Career Guidance"],
    career_paths: ["UI/UX Designer", "Product Designer", "Design Engineer"],
    session_types: ["Resume & Portfolio Review", "1:1 Career Guidance", "Mock Interview"],
    availability: [
      { id: "av-dk-1", mentor_id: "mentor-divya-004", day_of_week: 3, start_time: "17:00", end_time: "19:15" },
      { id: "av-dk-2", mentor_id: "mentor-divya-004", day_of_week: 6, start_time: "14:00", end_time: "16:15" },
    ],
  },
  {
    id: "mentor-siddharth-005",
    profile_id: "mentor-siddharth-005",
    full_name: "Siddharth Menon",
    avatar_url: null,
    mentor_type: "final_year_student",
    headline: "Final-Year B.Tech CS @ IIT Madras · Incoming SWE @ Atlassian",
    current_role: "Final-Year Student & Incoming SWE",
    company: "IIT Madras (Incoming Atlassian)",
    industry: "Software Engineering",
    years_experience: 1,
    education: "B.Tech Computer Science, IIT Madras (2027)",
    bio: "Completed two summer internships and cracked off-campus/on-campus SWE offers. Happy to share honest peer advice on DSA prep, hackathon projects, and internship applications.",
    linkedin_url: "https://linkedin.com/in/siddharth-menon-iitm",
    github_url: "https://github.com/sidmenon",
    portfolio_url: "https://sidmenon.dev",
    session_duration: 30,
    is_paid: false,
    hourly_rate: null,
    languages: ["English", "Hindi", "Malayalam"],
    target_students: ["1st/2nd Year Students", "3rd/4th Year Students"],
    expertise: ["DSA & Problem Solving", "Internship Prep", "Hackathons", "Full Stack"],
    technologies: ["TypeScript", "React", "Python", "C++", "Next.js", "PostgreSQL"],
    mentoring_topics: ["Internship Prep", "Resume Review", "Roadmap Check-in", "Project Reviews"],
    career_paths: ["Software Engineer", "Full Stack Developer"],
    session_types: ["Roadmap Check-in", "Resume & Portfolio Review", "1:1 Career Guidance"],
    availability: [
      { id: "av-sm-1", mentor_id: "mentor-siddharth-005", day_of_week: 1, start_time: "20:00", end_time: "21:30" },
      { id: "av-sm-2", mentor_id: "mentor-siddharth-005", day_of_week: 4, start_time: "20:00", end_time: "21:30" },
      { id: "av-sm-3", mentor_id: "mentor-siddharth-005", day_of_week: 0, start_time: "16:00", end_time: "18:00" },
    ],
  },
  {
    id: "mentor-sneha-006",
    profile_id: "mentor-sneha-006",
    full_name: "Sneha Kulkarni",
    avatar_url: null,
    mentor_type: "experienced_peer",
    headline: "M.Tech AI @ IISc Bengaluru · Ex-ML Research Intern @ NVIDIA",
    current_role: "Graduate Researcher & Ex-ML Intern",
    company: "IISc Bengaluru (Ex-NVIDIA)",
    industry: "AI & Machine Learning",
    years_experience: 2,
    education: "M.Tech Artificial Intelligence, IISc Bengaluru",
    bio: "Navigated GATE, research internships at NVIDIA, and open-source ML contributions. I help peers structure ML learning roadmaps and build reproducible GitHub projects.",
    linkedin_url: "https://linkedin.com/in/sneha-kulkarni-ai",
    github_url: "https://github.com/snehakulkarni",
    portfolio_url: null,
    session_duration: 45,
    is_paid: false,
    hourly_rate: null,
    languages: ["English", "Marathi", "Kannada"],
    target_students: ["1st/2nd Year Students", "3rd/4th Year Students", "Recent Graduates"],
    expertise: ["Machine Learning", "Computer Vision", "Research Guidance", "Open Source"],
    technologies: ["Python", "PyTorch", "HuggingFace", "CUDA", "Git"],
    mentoring_topics: ["Roadmap Check-in", "Project Reviews", "Research Guidance", "Career Guidance"],
    career_paths: ["AI/ML Engineer", "ML Research Intern", "Data Scientist"],
    session_types: ["Roadmap Check-in", "Project Review", "1:1 Career Guidance"],
    availability: [
      { id: "av-sk-1", mentor_id: "mentor-sneha-006", day_of_week: 2, start_time: "19:00", end_time: "20:30" },
      { id: "av-sk-2", mentor_id: "mentor-sneha-006", day_of_week: 6, start_time: "17:00", end_time: "19:15" },
    ],
  },
  {
    id: "mentor-pooja-007",
    profile_id: "mentor-pooja-007",
    full_name: "Pooja Reddy",
    avatar_url: null,
    mentor_type: "industry_professional",
    headline: "Product Manager @ Swiggy · Growth & Consumer Tech",
    current_role: "Product Manager",
    company: "Swiggy",
    industry: "Product Management",
    years_experience: 5,
    education: "B.Tech ECE, NIT Warangal · MBA, IIM Bangalore",
    bio: "PM at Swiggy driving retention and checkout conversion. Helping engineering students transition into APM/PM roles through product teardowns and structured thinking.",
    linkedin_url: "https://linkedin.com/in/pooja-reddy-pm",
    github_url: null,
    portfolio_url: "https://poojareddy.substack.com",
    session_duration: 45,
    is_paid: false,
    hourly_rate: null,
    languages: ["English", "Telugu", "Hindi"],
    target_students: ["3rd/4th Year Students", "Recent Graduates", "Career Switchers"],
    expertise: ["Product Management", "Product Strategy", "Growth Analytics", "Roadmapping"],
    technologies: ["SQL", "Mixpanel", "Figma", "Notion"],
    mentoring_topics: ["Career Guidance", "Mock Interview", "Resume Review", "Product Teardowns"],
    career_paths: ["Product Manager", "Associate Product Manager", "Product Analyst"],
    session_types: ["1:1 Career Guidance", "Mock Interview", "Resume & Portfolio Review"],
    availability: [
      { id: "av-pr-1", mentor_id: "mentor-pooja-007", day_of_week: 5, start_time: "19:00", end_time: "20:30" },
      { id: "av-pr-2", mentor_id: "mentor-pooja-007", day_of_week: 0, start_time: "10:00", end_time: "12:15" },
    ],
  },
]

const SEED_REVIEWS: MentorReview[] = [
  {
    id: "rev-1",
    mentor_id: "demo-mentor-001",
    student_id: "student-seed-1",
    student_name: "Kavya Iyer",
    booking_id: "seed-bk-completed-1",
    rating: 5,
    comment: "Ravi broke down my ML project architecture clearly and pointed out exact evaluation metrics to add before interviews.",
    session_topic: "Project Review",
    created_at: new Date(Date.now() - 86400_000 * 9).toISOString(),
  },
  {
    id: "rev-2",
    mentor_id: "demo-mentor-001",
    student_id: "student-seed-2",
    student_name: "Rohan Mehta",
    booking_id: "seed-bk-completed-2",
    rating: 5,
    comment: "Super actionable career roadmap advice. Left the call with a clear 4-week plan for PyTorch and SQL.",
    session_topic: "1:1 Career Guidance",
    created_at: new Date(Date.now() - 86400_000 * 18).toISOString(),
  },
  {
    id: "rev-3",
    mentor_id: "mentor-meera-002",
    student_id: "student-seed-3",
    student_name: "Ananya Verma",
    booking_id: null,
    rating: 5,
    comment: "Meera's SQL and experimentation mock interview felt just like a real Flipkart round.",
    session_topic: "Mock Interview",
    created_at: new Date(Date.now() - 86400_000 * 12).toISOString(),
  },
  {
    id: "rev-4",
    mentor_id: "mentor-arjun-003",
    student_id: "student-seed-4",
    student_name: "Vikram Rao",
    booking_id: null,
    rating: 5,
    comment: "Best system design feedback I've received. Helped me structure caching and sharding trade-offs.",
    session_topic: "Mock Interview",
    created_at: new Date(Date.now() - 86400_000 * 7).toISOString(),
  },
  {
    id: "rev-5",
    mentor_id: "mentor-divya-004",
    student_id: "student-seed-5",
    student_name: "Neha Gupta",
    booking_id: null,
    rating: 5,
    comment: "Divya gave concrete Figma case-study feedback that immediately improved my portfolio narrative.",
    session_topic: "Resume & Portfolio Review",
    created_at: new Date(Date.now() - 86400_000 * 14).toISOString(),
  },
  {
    id: "rev-6",
    mentor_id: "mentor-siddharth-005",
    student_id: "student-seed-6",
    student_name: "Aarav Jain",
    booking_id: null,
    rating: 5,
    comment: "Really relatable peer advice on balancing DSA with full-stack projects during 3rd year.",
    session_topic: "Roadmap Check-in",
    created_at: new Date(Date.now() - 86400_000 * 5).toISOString(),
  },
  {
    id: "rev-7",
    mentor_id: "mentor-sneha-006",
    student_id: "student-seed-7",
    student_name: "Ishita Bose",
    booking_id: null,
    rating: 5,
    comment: "Sneha helped me pick a reproducible CV project and structure my GitHub README properly.",
    session_topic: "Project Review",
    created_at: new Date(Date.now() - 86400_000 * 6).toISOString(),
  },
]

const SEED_BOOKINGS: BookingItem[] = [
  {
    id: "seed-bk-pending-1",
    mentor_id: "demo-mentor-001",
    mentor_name: "Ravi Kapoor",
    mentor_headline: "Senior ML & AI Systems Engineer helping students break into applied AI",
    mentor_company: "Google",
    student_id: "demo-student-001",
    student_name: "Priya Sharma",
    student_college: "IIT Bombay · 3rd Year CS",
    session_date: todayPlusDays(3),
    start_time: "18:00",
    end_time: "19:00",
    duration_minutes: 60,
    session_type: "Roadmap Check-in",
    objectives: "Transitioning from general SWE to AI/ML Engineering. Would love feedback on my PyTorch project and skill-gap priorities.",
    status: "Pending",
    is_paid: false,
    price_amount: 0,
    meeting_link: null,
    mentor_notes: null,
    student_notes: null,
    decline_reason: null,
    cancellation_reason: null,
    cancelled_by: null,
    completed_at: null,
    created_at: new Date(Date.now() - 3600_000 * 3).toISOString(),
    updated_at: new Date(Date.now() - 3600_000 * 3).toISOString(),
  },
  {
    id: "seed-bk-pending-2",
    mentor_id: "demo-mentor-001",
    mentor_name: "Ravi Kapoor",
    mentor_headline: "Senior ML & AI Systems Engineer helping students break into applied AI",
    mentor_company: "Google",
    student_id: "student-rohit-002",
    student_name: "Rohit Gupta",
    student_college: "NIT Trichy · Final Year",
    session_date: todayPlusDays(5),
    start_time: "10:00",
    end_time: "11:00",
    duration_minutes: 60,
    session_type: "Resume & Portfolio Review",
    objectives: "Applying for ML/DS internships this winter. Need review of two end-to-end NLP projects.",
    status: "Pending",
    is_paid: false,
    price_amount: 0,
    meeting_link: null,
    mentor_notes: null,
    student_notes: null,
    decline_reason: null,
    cancellation_reason: null,
    cancelled_by: null,
    completed_at: null,
    created_at: new Date(Date.now() - 3600_000 * 7).toISOString(),
    updated_at: new Date(Date.now() - 3600_000 * 7).toISOString(),
  },
  {
    id: "seed-bk-accepted-1",
    mentor_id: "demo-mentor-001",
    mentor_name: "Ravi Kapoor",
    mentor_headline: "Senior ML & AI Systems Engineer helping students break into applied AI",
    mentor_company: "Google",
    student_id: "student-arjun-003",
    student_name: "Arjun Kumar",
    student_college: "VIT Vellore · 3rd Year",
    session_date: todayPlusDays(2),
    start_time: "19:00",
    end_time: "20:00",
    duration_minutes: 60,
    session_type: "Project Review",
    objectives: "Walk through my RAG pipeline evaluation setup and latency bottlenecks.",
    status: "Accepted",
    is_paid: false,
    price_amount: 0,
    meeting_link: "https://meet.google.com/careeros-ml-review",
    mentor_notes: "Reviewing RAG chunking and retrieval metrics.",
    student_notes: null,
    decline_reason: null,
    cancellation_reason: null,
    cancelled_by: null,
    completed_at: null,
    created_at: new Date(Date.now() - 86400_000 * 2).toISOString(),
    updated_at: new Date(Date.now() - 86400_000 * 1).toISOString(),
  },
  {
    id: "seed-bk-completed-1",
    mentor_id: "demo-mentor-001",
    mentor_name: "Ravi Kapoor",
    mentor_headline: "Senior ML & AI Systems Engineer helping students break into applied AI",
    mentor_company: "Google",
    student_id: "student-seed-1",
    student_name: "Kavya Iyer",
    student_college: "BITS Goa · Final Year",
    session_date: todayPlusDays(-9),
    start_time: "18:00",
    end_time: "19:00",
    duration_minutes: 60,
    session_type: "Project Review",
    objectives: "Feedback on ML feature store project before campus placements.",
    status: "Completed",
    is_paid: false,
    price_amount: 0,
    meeting_link: "https://meet.google.com/careeros-past-1",
    mentor_notes: "Strong fundamentals. Recommended adding precision-recall curves and Dockerized inference endpoint.",
    student_notes: null,
    decline_reason: null,
    cancellation_reason: null,
    cancelled_by: null,
    completed_at: new Date(Date.now() - 86400_000 * 9).toISOString(),
    created_at: new Date(Date.now() - 86400_000 * 12).toISOString(),
    updated_at: new Date(Date.now() - 86400_000 * 9).toISOString(),
  },
  {
    id: "seed-bk-completed-student-1",
    mentor_id: "mentor-sneha-006",
    mentor_name: "Sneha Kulkarni",
    mentor_headline: "M.Tech AI @ IISc Bengaluru · Ex-ML Research Intern @ NVIDIA",
    mentor_company: "IISc Bengaluru (Ex-NVIDIA)",
    student_id: "demo-student-001",
    student_name: "Priya Sharma",
    student_college: "IIT Bombay · 3rd Year CS",
    session_date: todayPlusDays(-6),
    start_time: "19:00",
    end_time: "19:45",
    duration_minutes: 45,
    session_type: "1:1 Career Guidance",
    objectives: "Understanding how to structure a reproducible ML portfolio repo.",
    status: "Completed",
    is_paid: false,
    price_amount: 0,
    meeting_link: null,
    mentor_notes: "Focus on clean experiment tracking and clear README benchmarks.",
    student_notes: null,
    decline_reason: null,
    cancellation_reason: null,
    cancelled_by: null,
    completed_at: new Date(Date.now() - 86400_000 * 6).toISOString(),
    created_at: new Date(Date.now() - 86400_000 * 10).toISOString(),
    updated_at: new Date(Date.now() - 86400_000 * 6).toISOString(),
  },
]

const SEED_STUDENT_PROFILES: Record<
  string,
  Omit<PermittedStudentSummary, "sessions_count" | "completed_count" | "pending_count" | "last_session_date" | "bookings">
> = {
  "demo-student-001": {
    student_id: "demo-student-001",
    full_name: "Priya Sharma",
    college: "IIT Bombay",
    degree: "B.Tech",
    branch: "Computer Science",
    academic_year: "3rd Year",
    target_career: "AI/ML Engineer",
    career_readiness: 72,
    skills: [
      { name: "Python", level: 4 },
      { name: "SQL", level: 3 },
      { name: "PyTorch", level: 3 },
      { name: "Git", level: 4 },
    ],
    roadmap_phase: "Phase 2: Applied ML & Model Evaluation",
  },
  "student-rohit-002": {
    student_id: "student-rohit-002",
    full_name: "Rohit Gupta",
    college: "NIT Trichy",
    degree: "B.Tech",
    branch: "Computer Science",
    academic_year: "Final Year",
    target_career: "Data Scientist",
    career_readiness: 68,
    skills: [
      { name: "Python", level: 4 },
      { name: "NLP", level: 3 },
      { name: "Scikit-learn", level: 3 },
    ],
    roadmap_phase: "Phase 3: Portfolio & Interview Readiness",
  },
  "student-arjun-003": {
    student_id: "student-arjun-003",
    full_name: "Arjun Kumar",
    college: "VIT Vellore",
    degree: "B.Tech",
    branch: "AI & Data Science",
    academic_year: "3rd Year",
    target_career: "AI/ML Engineer",
    career_readiness: 64,
    skills: [
      { name: "Python", level: 4 },
      { name: "LangChain", level: 3 },
      { name: "Docker", level: 2 },
    ],
    roadmap_phase: "Phase 2: LLM Systems & Retrieval",
  },
  "student-seed-1": {
    student_id: "student-seed-1",
    full_name: "Kavya Iyer",
    college: "BITS Goa",
    degree: "B.E.",
    branch: "Computer Science",
    academic_year: "Final Year",
    target_career: "Machine Learning Engineer",
    career_readiness: 84,
    skills: [
      { name: "Python", level: 5 },
      { name: "PyTorch", level: 4 },
      { name: "Docker", level: 4 },
    ],
    roadmap_phase: "Phase 4: Placement & System Design",
  },
}

// ---------- INTERNAL HELPERS ----------
function getAllReviewsLocal(): MentorReview[] {
  const stored = readJson<MentorReview[] | null>(STORAGE_KEYS.reviews, null)
  if (!stored) {
    writeJson(STORAGE_KEYS.reviews, SEED_REVIEWS)
    return SEED_REVIEWS
  }
  return stored
}

function getAllBookingsLocal(): BookingItem[] {
  const stored = readJson<BookingItem[] | null>(STORAGE_KEYS.bookings, null)
  if (!stored) {
    writeJson(STORAGE_KEYS.bookings, SEED_BOOKINGS)
    return SEED_BOOKINGS
  }
  return stored
}

function computeRating(reviews: MentorReview[]): { avg: number | null; count: number } {
  if (reviews.length === 0) return { avg: null, count: 0 }
  const sum = reviews.reduce((acc, r) => acc + r.rating, 0)
  return { avg: Math.round((sum / reviews.length) * 10) / 10, count: reviews.length }
}

function timeToMinutes(t: string): number {
  const [h, m] = t.split(":").map(Number)
  return (h || 0) * 60 + (m || 0)
}

function minutesToTime(mins: number): string {
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`
}

export function timesOverlap(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  const as = timeToMinutes(aStart)
  const ae = timeToMinutes(aEnd)
  const bs = timeToMinutes(bStart)
  const be = timeToMinutes(bEnd)
  return as < be && bs < ae
}

// ---------- PUBLIC API ----------
export async function fetchMentors(): Promise<MentorDirectoryItem[]> {
  const localOverrides = readJson<Record<string, Partial<MentorDirectoryItem>>>(STORAGE_KEYS.mentors_override, {})
  const availOverrides = readJson<Record<string, MentorAvailabilitySlot[]>>(STORAGE_KEYS.availability_override, {})
  const localReviews = getAllReviewsLocal()

  if (!DEMO_MODE) {
    try {
      const [{ data: mpRows }, { data: profileRows }, { data: availRows }, { data: revRows }] = await Promise.all([
        supabase.from("mentor_profiles").select("*"),
        supabase.from("profiles").select("id, full_name, avatar_url").eq("role", "mentor"),
        supabase.from("mentor_availability").select("*"),
        supabase.from("mentor_reviews").select("*"),
      ])

      if (mpRows && mpRows.length > 0) {
        const profMap = new Map((profileRows ?? []).map((p) => [p.id, p]))
        const liveMentors: MentorDirectoryItem[] = mpRows.map((mp) => {
          const prof = profMap.get(mp.profile_id)
          const av = (availRows ?? [])
            .filter((a) => a.mentor_id === mp.profile_id)
            .map((a) => ({
              id: a.id,
              mentor_id: a.mentor_id,
              day_of_week: a.day_of_week,
              start_time: String(a.start_time).slice(0, 5),
              end_time: String(a.end_time).slice(0, 5),
            }))
          const revs: MentorReview[] = (revRows ?? [])
            .filter((r) => r.mentor_id === mp.profile_id)
            .map((r) => ({
              id: r.id,
              mentor_id: r.mentor_id,
              student_id: r.student_id,
              student_name: "Student",
              booking_id: r.booking_id,
              rating: r.rating,
              comment: r.comment,
              session_topic: r.session_topic,
              created_at: r.created_at,
            }))
          const { avg, count } = computeRating(revs)
          return {
            id: mp.profile_id,
            profile_id: mp.profile_id,
            full_name: prof?.full_name ?? "CareerOS Mentor",
            avatar_url: prof?.avatar_url ?? null,
            mentor_type: (mp.mentor_type as MentorType) ?? "industry_professional",
            headline: mp.headline ?? `${mp.current_role ?? "Mentor"} @ ${mp.company ?? "Tech"}`,
            current_role: mp.current_role ?? "Mentor",
            company: mp.company ?? "Independent",
            industry: mp.industry ?? "Technology",
            years_experience: mp.years_experience ?? 0,
            education: mp.education ?? "",
            bio: mp.bio ?? "",
            linkedin_url: mp.linkedin_url,
            github_url: mp.github_url,
            portfolio_url: mp.portfolio_url,
            session_duration: mp.session_duration ?? 60,
            is_paid: mp.is_paid,
            hourly_rate: mp.hourly_rate,
            languages: mp.languages ?? ["English"],
            target_students: mp.target_students ?? [],
            expertise: mp.expertise ?? [],
            technologies: mp.technologies ?? [],
            mentoring_topics: mp.mentoring_topics ?? [],
            career_paths: mp.career_paths ?? [],
            session_types: mp.session_types ?? ["1:1 Career Guidance", "Resume & Portfolio Review"],
            availability: av,
            reviews: revs,
            rating_avg: avg,
            review_count: count,
          }
        })
        return liveMentors
      }
    } catch (err) {
      console.warn("[MentorService] Failed to fetch live mentors, using catalog:", err)
    }
  }

  return SEED_MENTORS.map((seed) => {
    const ov = localOverrides[seed.id] ?? {}
    const merged = { ...seed, ...ov }
    const availability = availOverrides[seed.id] ?? merged.availability
    const reviews = localReviews
      .filter((r) => r.mentor_id === seed.id)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
    const { avg, count } = computeRating(reviews)
    return {
      ...merged,
      availability,
      reviews,
      rating_avg: avg,
      review_count: count,
    }
  })
}

export async function fetchMentorById(mentorId: string): Promise<MentorDirectoryItem | null> {
  const all = await fetchMentors()
  return all.find((m) => m.id === mentorId) ?? null
}

export async function upsertMentorProfile(
  mentorId: string,
  updates: Partial<Omit<MentorDirectoryItem, "id" | "profile_id" | "reviews" | "rating_avg" | "review_count">>
): Promise<void> {
  if (!DEMO_MODE && isUuid(mentorId)) {
    await supabase.from("mentor_profiles").upsert(
      {
        profile_id: mentorId,
        headline: updates.headline,
        current_role: updates.current_role,
        company: updates.company,
        industry: updates.industry,
        years_experience: updates.years_experience,
        education: updates.education,
        bio: updates.bio,
        linkedin_url: updates.linkedin_url,
        github_url: updates.github_url,
        portfolio_url: updates.portfolio_url,
        session_duration: updates.session_duration,
        is_paid: updates.is_paid,
        hourly_rate: updates.hourly_rate,
        languages: updates.languages,
        target_students: updates.target_students,
        expertise: updates.expertise,
        technologies: updates.technologies,
        mentoring_topics: updates.mentoring_topics,
        career_paths: updates.career_paths,
        mentor_type: updates.mentor_type,
        session_types: updates.session_types,
      },
      { onConflict: "profile_id" }
    )
    if (updates.full_name) {
      await supabase.from("profiles").update({ full_name: updates.full_name }).eq("id", mentorId)
    }
  }

  const overrides = readJson<Record<string, Partial<MentorDirectoryItem>>>(STORAGE_KEYS.mentors_override, {})
  overrides[mentorId] = { ...(overrides[mentorId] ?? {}), ...updates }
  writeJson(STORAGE_KEYS.mentors_override, overrides)
}

export async function saveMentorAvailability(
  mentorId: string,
  slots: Omit<MentorAvailabilitySlot, "mentor_id">[],
  pricing: { is_paid: boolean; hourly_rate: number | null; session_duration: number }
): Promise<void> {
  const normalized: MentorAvailabilitySlot[] = slots.map((s) => ({
    ...s,
    mentor_id: mentorId,
  }))

  if (!DEMO_MODE && isUuid(mentorId)) {
    await supabase.from("mentor_availability").delete().eq("mentor_id", mentorId)
    if (normalized.length > 0) {
      await supabase.from("mentor_availability").insert(
        normalized.map((s) => ({
          mentor_id: mentorId,
          day_of_week: s.day_of_week,
          start_time: s.start_time,
          end_time: s.end_time,
        }))
      )
    }
    await supabase
      .from("mentor_profiles")
      .update({
        is_paid: pricing.is_paid,
        hourly_rate: pricing.is_paid ? pricing.hourly_rate : null,
        session_duration: pricing.session_duration,
      })
      .eq("profile_id", mentorId)
  }

  const availOverrides = readJson<Record<string, MentorAvailabilitySlot[]>>(STORAGE_KEYS.availability_override, {})
  availOverrides[mentorId] = normalized
  writeJson(STORAGE_KEYS.availability_override, availOverrides)

  const overrides = readJson<Record<string, Partial<MentorDirectoryItem>>>(STORAGE_KEYS.mentors_override, {})
  overrides[mentorId] = {
    ...(overrides[mentorId] ?? {}),
    is_paid: pricing.is_paid,
    hourly_rate: pricing.is_paid ? pricing.hourly_rate : null,
    session_duration: pricing.session_duration,
  }
  writeJson(STORAGE_KEYS.mentors_override, overrides)
}

export function calculateMentorProfileCompletion(mentor: MentorDirectoryItem): {
  percent: number
  missing: string[]
} {
  const checks: [string, boolean][] = [
    ["Headline", Boolean(mentor.headline?.trim())],
    ["Role & Company", Boolean(mentor.current_role?.trim() && mentor.company?.trim())],
    ["Bio (20+ chars)", Boolean(mentor.bio && mentor.bio.trim().length >= 20)],
    ["Education", Boolean(mentor.education?.trim())],
    ["Expertise", mentor.expertise.length > 0],
    ["Technologies", mentor.technologies.length > 0],
    ["Career Paths", mentor.career_paths.length > 0],
    ["Mentoring Topics", mentor.mentoring_topics.length > 0],
    ["LinkedIn / Portfolio", Boolean(mentor.linkedin_url || mentor.portfolio_url || mentor.github_url)],
    ["Weekly Availability", mentor.availability.length > 0],
  ]
  const done = checks.filter(([, ok]) => ok).length
  const missing = checks.filter(([, ok]) => !ok).map(([label]) => label)
  return { percent: Math.round((done / checks.length) * 100), missing }
}

// ---------- SLOT GENERATION & CONFLICT CHECKING ----------
export function getAvailableSlotsForDate(
  mentor: MentorDirectoryItem,
  dateStr: string,
  mentorBookings: BookingItem[]
): BookableSlot[] {
  if (!dateStr) return []
  const [y, m, d] = dateStr.split("-").map(Number)
  const dateObj = new Date(y, (m || 1) - 1, d || 1)
  const dayOfWeek = dateObj.getDay()

  const dayWindows = mentor.availability.filter((a) => a.day_of_week === dayOfWeek)
  if (dayWindows.length === 0) return []

  const duration = Math.max(15, mentor.session_duration || 60)
  const activeBookings = mentorBookings.filter(
    (b) =>
      b.mentor_id === mentor.id &&
      b.session_date === dateStr &&
      (b.status === "Pending" || b.status === "Accepted")
  )

  const todayStr = formatLocalDate(new Date())
  const nowMinutes = new Date().getHours() * 60 + new Date().getMinutes()

  const slots: BookableSlot[] = []
  for (const w of dayWindows) {
    let cursor = timeToMinutes(w.start_time)
    const endMins = timeToMinutes(w.end_time)
    while (cursor + duration <= endMins) {
      const sTime = minutesToTime(cursor)
      const eTime = minutesToTime(cursor + duration)
      const isPastToday = dateStr === todayStr && cursor <= nowMinutes
      const conflict = activeBookings.find((b) => timesOverlap(sTime, eTime, b.start_time, b.end_time))

      if (!isPastToday) {
        slots.push({
          start_time: sTime,
          end_time: eTime,
          isBooked: Boolean(conflict),
          bookedReason: conflict ? `Already ${conflict.status}` : undefined,
        })
      }
      cursor += duration
    }
  }
  return slots
}

export async function fetchMentorBusyBookings(mentorId: string): Promise<BookingItem[]> {
  if (!DEMO_MODE && isUuid(mentorId)) {
    const { data } = await supabase
      .from("mentor_bookings")
      .select("*")
      .eq("mentor_id", mentorId)
      .in("status", ["Pending", "Accepted"])
    if (data) {
      return data.map((row) => ({
        ...row,
        start_time: String(row.start_time).slice(0, 5),
        end_time: String(row.end_time).slice(0, 5),
        mentor_name: "",
        mentor_headline: "",
        mentor_company: "",
        student_name: "",
        student_college: "",
        price_amount: Number(row.price_amount ?? 0),
      }))
    }
  }
  return getAllBookingsLocal().filter(
    (b) => b.mentor_id === mentorId && (b.status === "Pending" || b.status === "Accepted")
  )
}

export async function fetchStudentBookings(studentId: string): Promise<BookingItem[]> {
  const localForStudent = getAllBookingsLocal().filter((b) => b.student_id === studentId)

  if (!DEMO_MODE && isUuid(studentId)) {
    const { data } = await supabase
      .from("mentor_bookings")
      .select("*")
      .eq("student_id", studentId)
      .order("session_date", { ascending: true })
    if (data) {
      const mentors = await fetchMentors()
      const mentorMap = new Map(mentors.map((m) => [m.id, m]))
      const remote = data.map((row) => {
        const m = mentorMap.get(row.mentor_id)
        return {
          ...row,
          start_time: String(row.start_time).slice(0, 5),
          end_time: String(row.end_time).slice(0, 5),
          mentor_name: m?.full_name ?? "Mentor",
          mentor_headline: m?.headline ?? "",
          mentor_company: m?.company ?? "",
          student_name: "You",
          student_college: "",
          price_amount: Number(row.price_amount ?? 0),
        }
      })
      const remoteIds = new Set(remote.map((r) => r.id))
      return [...remote, ...localForStudent.filter((l) => !remoteIds.has(l.id))].sort((a, b) =>
        `${a.session_date} ${a.start_time}`.localeCompare(`${b.session_date} ${b.start_time}`)
      )
    }
  }
  return localForStudent.sort((a, b) =>
    `${a.session_date} ${a.start_time}`.localeCompare(`${b.session_date} ${b.start_time}`)
  )
}

export async function fetchMentorBookings(mentorId: string): Promise<BookingItem[]> {
  if (!DEMO_MODE && isUuid(mentorId)) {
    const { data } = await supabase
      .from("mentor_bookings")
      .select("*")
      .eq("mentor_id", mentorId)
      .order("session_date", { ascending: true })
    if (data) {
      const studentIds = Array.from(new Set(data.map((d) => d.student_id)))
      const [{ data: profs }, { data: sProfs }] = await Promise.all([
        supabase.from("profiles").select("id, full_name").in("id", studentIds),
        supabase.from("student_profiles").select("profile_id, college, academic_year, branch").in("profile_id", studentIds),
      ])
      const pMap = new Map((profs ?? []).map((p) => [p.id, p]))
      const spMap = new Map((sProfs ?? []).map((s) => [s.profile_id, s]))
      return data.map((row) => {
        const sp = spMap.get(row.student_id)
        return {
          ...row,
          start_time: String(row.start_time).slice(0, 5),
          end_time: String(row.end_time).slice(0, 5),
          mentor_name: "You",
          mentor_headline: "",
          mentor_company: "",
          student_name: pMap.get(row.student_id)?.full_name ?? "Student",
          student_college: [sp?.college, sp?.academic_year, sp?.branch].filter(Boolean).join(" · "),
          price_amount: Number(row.price_amount ?? 0),
        }
      })
    }
  }
  return getAllBookingsLocal()
    .filter((b) => b.mentor_id === mentorId)
    .sort((a, b) => `${a.session_date} ${a.start_time}`.localeCompare(`${b.session_date} ${b.start_time}`))
}

export async function createBooking(input: {
  mentor: MentorDirectoryItem
  student_id: string
  student_name: string
  student_college: string
  session_date: string
  start_time: string
  end_time: string
  session_type: string
  objectives: string
}): Promise<{ booking?: BookingItem; error?: string }> {
  const existingAll = getAllBookingsLocal()

  // 1. Check mentor conflict
  const mentorBusy = await fetchMentorBusyBookings(input.mentor.id)
  const mentorConflict = mentorBusy.find(
    (b) =>
      b.session_date === input.session_date &&
      timesOverlap(input.start_time, input.end_time, b.start_time, b.end_time)
  )
  if (mentorConflict) {
    return { error: "This time slot was just reserved. Please pick another available slot." }
  }

  // 2. Check student conflict
  const studentBookings = await fetchStudentBookings(input.student_id)
  const studentConflict = studentBookings.find(
    (b) =>
      (b.status === "Pending" || b.status === "Accepted") &&
      b.session_date === input.session_date &&
      timesOverlap(input.start_time, input.end_time, b.start_time, b.end_time)
  )
  if (studentConflict) {
    return {
      error: `You already have a ${studentConflict.status.toLowerCase()} session with ${studentConflict.mentor_name} at ${studentConflict.start_time} on ${input.session_date}.`,
    }
  }

  const now = new Date().toISOString()
  const duration = input.mentor.session_duration || 60
  const priceAmount =
    input.mentor.is_paid && input.mentor.hourly_rate
      ? Math.round((input.mentor.hourly_rate * duration) / 60)
      : 0

  if (!DEMO_MODE && isUuid(input.mentor.id) && isUuid(input.student_id)) {
    const { data, error } = await supabase
      .from("mentor_bookings")
      .insert({
        mentor_id: input.mentor.id,
        student_id: input.student_id,
        session_date: input.session_date,
        start_time: input.start_time,
        end_time: input.end_time,
        duration_minutes: duration,
        session_type: input.session_type,
        objectives: input.objectives,
        status: "Pending",
        is_paid: input.mentor.is_paid,
        price_amount: priceAmount,
      })
      .select("*")
      .single()

    if (error) {
      return {
        error: error.code === "23505"
          ? "This slot is no longer available due to a booking conflict."
          : error.message,
      }
    }

    await Promise.all([
      createNotification({
        user_id: input.mentor.id,
        type: "booking_request",
        title: "New Mentorship Request",
        message: `${input.student_name} requested a ${input.session_type} session on ${input.session_date} at ${input.start_time}.`,
        link: "/mentor/requests",
      }),
      createNotification({
        user_id: input.student_id,
        type: "booking_request",
        title: "Booking Request Sent",
        message: `Your ${input.session_type} request with ${input.mentor.full_name} for ${input.session_date} (${input.start_time}) is Pending.`,
        link: "/student/mentors",
      }),
    ])

    return {
      booking: {
        ...data,
        start_time: String(data.start_time).slice(0, 5),
        end_time: String(data.end_time).slice(0, 5),
        mentor_name: input.mentor.full_name,
        mentor_headline: input.mentor.headline,
        mentor_company: input.mentor.company,
        student_name: input.student_name,
        student_college: input.student_college,
        price_amount: Number(data.price_amount ?? 0),
      },
    }
  }

  const newBooking: BookingItem = {
    id: `bk-${Date.now()}`,
    mentor_id: input.mentor.id,
    mentor_name: input.mentor.full_name,
    mentor_headline: input.mentor.headline,
    mentor_company: input.mentor.company,
    student_id: input.student_id,
    student_name: input.student_name,
    student_college: input.student_college,
    session_date: input.session_date,
    start_time: input.start_time,
    end_time: input.end_time,
    duration_minutes: duration,
    session_type: input.session_type,
    objectives: input.objectives,
    status: "Pending",
    is_paid: input.mentor.is_paid,
    price_amount: priceAmount,
    meeting_link: null,
    mentor_notes: null,
    student_notes: null,
    decline_reason: null,
    cancellation_reason: null,
    cancelled_by: null,
    completed_at: null,
    created_at: now,
    updated_at: now,
  }
  writeJson(STORAGE_KEYS.bookings, [newBooking, ...existingAll])
  const notifPromises: Promise<void>[] = [
    createNotification({
      user_id: input.student_id,
      type: "booking_request",
      title: "Booking Request Sent",
      message: `Your ${input.session_type} request with ${input.mentor.full_name} for ${input.session_date} (${input.start_time}) is Pending.`,
      link: "/student/mentors",
    }),
  ]
  if (DEMO_MODE || isUuid(input.mentor.id)) {
    notifPromises.push(
      createNotification({
        user_id: input.mentor.id,
        type: "booking_request",
        title: "New Mentorship Request",
        message: `${input.student_name} requested a ${input.session_type} session on ${input.session_date} at ${input.start_time}.`,
        link: "/mentor/requests",
      })
    )
  }
  await Promise.all(notifPromises)
  return { booking: newBooking }
}

async function emitBookingStatusNotification(
  booking: {
    mentor_id: string
    student_id: string
    mentor_name: string
    student_name: string
    session_date: string
    start_time: string
    session_type: string
  },
  patch: {
    status?: BookingStatus
    cancelled_by?: "student" | "mentor" | null
    decline_reason?: string | null
  }
) {
  if (!patch.status) return
  if (patch.status === "Accepted") {
    await createNotification({
      user_id: booking.student_id,
      type: "booking_accepted",
      title: "Session Accepted",
      message: `${booking.mentor_name || "Your mentor"} accepted your ${booking.session_type} session on ${booking.session_date} at ${booking.start_time}.`,
      link: "/student/mentors",
    })
  } else if (patch.status === "Declined") {
    await createNotification({
      user_id: booking.student_id,
      type: "booking_declined",
      title: "Session Request Declined",
      message: `${booking.mentor_name || "Your mentor"} declined your request for ${booking.session_date} (${booking.start_time}).${patch.decline_reason ? ` Reason: ${patch.decline_reason}` : ""}`,
      link: "/student/mentors",
    })
  } else if (patch.status === "Cancelled") {
    if (patch.cancelled_by === "student") {
      await createNotification({
        user_id: booking.mentor_id,
        type: "booking_cancelled",
        title: "Session Cancelled by Student",
        message: `${booking.student_name || "A student"} cancelled the ${booking.session_type} session on ${booking.session_date} at ${booking.start_time}.`,
        link: "/mentor/requests",
      })
    } else {
      await createNotification({
        user_id: booking.student_id,
        type: "booking_cancelled",
        title: "Session Cancelled by Mentor",
        message: `${booking.mentor_name || "Your mentor"} cancelled the ${booking.session_type} session on ${booking.session_date} at ${booking.start_time}.`,
        link: "/student/mentors",
      })
    }
  } else if (patch.status === "Completed") {
    await createNotification({
      user_id: booking.student_id,
      type: "booking_completed",
      title: "Session Completed",
      message: `Your ${booking.session_type} session with ${booking.mentor_name || "your mentor"} on ${booking.session_date} is complete. View notes & leave a review!`,
      link: "/student/mentors",
    })
  }
}

export async function updateBooking(
  bookingId: string,
  patch: {
    status?: BookingStatus
    meeting_link?: string | null
    mentor_notes?: string | null
    student_notes?: string | null
    decline_reason?: string | null
    cancellation_reason?: string | null
    cancelled_by?: "student" | "mentor" | null
    completed_at?: string | null
  }
): Promise<{ error?: string }> {
  if (!DEMO_MODE && isUuid(bookingId)) {
    const { data: existing } = await supabase
      .from("mentor_bookings")
      .select("mentor_id, student_id, session_date, start_time, session_type")
      .eq("id", bookingId)
      .single()

    const { error } = await supabase.from("mentor_bookings").update(patch).eq("id", bookingId)
    if (error) return { error: error.message }

    if (existing && patch.status) {
      await emitBookingStatusNotification(
        {
          mentor_id: existing.mentor_id,
          student_id: existing.student_id,
          mentor_name: "Your mentor",
          student_name: "Student",
          session_date: existing.session_date,
          start_time: String(existing.start_time).slice(0, 5),
          session_type: existing.session_type,
        },
        patch
      )
    }
    return {}
  }

  const all = getAllBookingsLocal()
  const target = all.find((b) => b.id === bookingId)
  if (!target) return { error: "Booking not found" }

  if (patch.status === "Accepted") {
    const conflict = all.find(
      (b) =>
        b.id !== bookingId &&
        b.mentor_id === target.mentor_id &&
        b.status === "Accepted" &&
        b.session_date === target.session_date &&
        timesOverlap(target.start_time, target.end_time, b.start_time, b.end_time)
    )
    if (conflict) {
      return { error: `Conflict with another accepted session (${conflict.student_name} at ${conflict.start_time}).` }
    }
  }

  const updated = all.map((b) =>
    b.id === bookingId
      ? {
          ...b,
          ...patch,
          updated_at: new Date().toISOString(),
        }
      : b
  )
  writeJson(STORAGE_KEYS.bookings, updated)
  await emitBookingStatusNotification(target, patch)
  return {}
}

// ---------- REVIEWS ----------
export async function submitMentorReview(input: {
  mentor_id: string
  student_id: string
  student_name: string
  booking_id: string
  rating: number
  comment: string
  session_topic: string
}): Promise<{ review?: MentorReview; error?: string }> {
  if (!DEMO_MODE && isUuid(input.mentor_id) && isUuid(input.booking_id)) {
    const { data, error } = await supabase
      .from("mentor_reviews")
      .insert({
        mentor_id: input.mentor_id,
        student_id: input.student_id,
        booking_id: input.booking_id,
        rating: input.rating,
        comment: input.comment,
        session_topic: input.session_topic,
      })
      .select("*")
      .single()

    if (error) return { error: error.message }
    return {
      review: {
        ...data,
        student_name: input.student_name,
      },
    }
  }

  const reviews = getAllReviewsLocal()
  if (reviews.some((r) => r.booking_id === input.booking_id)) {
    return { error: "You have already submitted a review for this session." }
  }
  const newReview: MentorReview = {
    id: `rev-${Date.now()}`,
    mentor_id: input.mentor_id,
    student_id: input.student_id,
    student_name: input.student_name,
    booking_id: input.booking_id,
    rating: input.rating,
    comment: input.comment,
    session_topic: input.session_topic,
    created_at: new Date().toISOString(),
  }
  writeJson(STORAGE_KEYS.reviews, [newReview, ...reviews])
  return { review: newReview }
}

// ---------- PERMITTED STUDENT PROFILES FOR MENTOR ----------
export async function fetchPermittedStudentsForMentor(mentorId: string): Promise<PermittedStudentSummary[]> {
  const bookings = await fetchMentorBookings(mentorId)
  const byStudent = new Map<string, BookingItem[]>()
  for (const b of bookings) {
    const list = byStudent.get(b.student_id) ?? []
    list.push(b)
    byStudent.set(b.student_id, list)
  }

  const studentIds = Array.from(byStudent.keys())
  if (studentIds.length === 0) return []

  if (!DEMO_MODE && isUuid(mentorId)) {
    const [{ data: profs }, { data: sProfs }, { data: skillRows }] = await Promise.all([
      supabase.from("profiles").select("id, full_name").in("id", studentIds),
      supabase.from("student_profiles").select("*").in("profile_id", studentIds),
      supabase.from("profile_skills").select("profile_id, skill_name, level").in("profile_id", studentIds),
    ])
    const pMap = new Map((profs ?? []).map((p) => [p.id, p]))
    const spMap = new Map((sProfs ?? []).map((s) => [s.profile_id, s]))

    return studentIds.map((sid) => {
      const studentBookings = byStudent.get(sid) ?? []
      const sp = spMap.get(sid)
      const prof = pMap.get(sid)
      const skills = (skillRows ?? [])
        .filter((sk) => sk.profile_id === sid)
        .map((sk) => ({ name: sk.skill_name, level: sk.level }))
      const completed = studentBookings.filter((b) => b.status === "Completed")
      const pending = studentBookings.filter((b) => b.status === "Pending")
      const latest = [...studentBookings].sort((a, b) => b.session_date.localeCompare(a.session_date))[0]

      return {
        student_id: sid,
        full_name: prof?.full_name ?? studentBookings[0]?.student_name ?? "Student",
        college: sp?.college ?? "University",
        degree: sp?.degree ?? "",
        branch: sp?.branch ?? "",
        academic_year: sp?.academic_year ?? "",
        target_career: sp?.target_career ?? "Not specified",
        career_readiness: sp?.career_readiness ?? 50,
        skills,
        roadmap_phase: null,
        sessions_count: studentBookings.length,
        completed_count: completed.length,
        pending_count: pending.length,
        last_session_date: latest?.session_date ?? null,
        bookings: studentBookings,
      }
    })
  }

  return studentIds.map((sid) => {
    const studentBookings = byStudent.get(sid) ?? []
    const seed = SEED_STUDENT_PROFILES[sid]
    const completed = studentBookings.filter((b) => b.status === "Completed")
    const pending = studentBookings.filter((b) => b.status === "Pending")
    const latest = [...studentBookings].sort((a, b) => b.session_date.localeCompare(a.session_date))[0]

    return {
      student_id: sid,
      full_name: seed?.full_name ?? studentBookings[0]?.student_name ?? "Student",
      college: seed?.college ?? studentBookings[0]?.student_college ?? "University",
      degree: seed?.degree ?? "B.Tech",
      branch: seed?.branch ?? "Computer Science",
      academic_year: seed?.academic_year ?? "3rd Year",
      target_career: seed?.target_career ?? "Software Engineer",
      career_readiness: seed?.career_readiness ?? 65,
      skills: seed?.skills ?? [],
      roadmap_phase: seed?.roadmap_phase ?? null,
      sessions_count: studentBookings.length,
      completed_count: completed.length,
      pending_count: pending.length,
      last_session_date: latest?.session_date ?? null,
      bookings: studentBookings,
    }
  })
}

// ---------- AI MATCH CACHE ----------
export function loadCachedAIMatches(studentId: string): {
  matches: MentorMatchRecommendation[]
  isDemo: boolean
} | null {
  const map = readJson<Record<string, { matches: MentorMatchRecommendation[]; isDemo: boolean }>>(
    STORAGE_KEYS.ai_matches,
    {}
  )
  return map[studentId] ?? null
}

export async function saveAIMatches(
  studentId: string,
  matches: MentorMatchRecommendation[],
  isDemo: boolean
): Promise<void> {
  const map = readJson<Record<string, { matches: MentorMatchRecommendation[]; isDemo: boolean }>>(
    STORAGE_KEYS.ai_matches,
    {}
  )
  map[studentId] = { matches, isDemo }
  writeJson(STORAGE_KEYS.ai_matches, map)

  if (!DEMO_MODE && isUuid(studentId)) {
    await supabase.from("mentor_ai_matches").delete().eq("student_id", studentId)
    if (matches.length > 0) {
      await supabase.from("mentor_ai_matches").insert(
        matches.map((m) => ({
          student_id: studentId,
          mentor_id: m.mentor_id,
          match_score: m.match_score,
          explanation: m.explanation,
          matched_dimensions: m.matched_factors,
          is_demo: isDemo,
        }))
      )
    }
  }
}
