import { supabase, DEMO_MODE } from "@/lib/supabase"
import { createNotification } from "./notificationService"
import { matchOpportunity } from "@/opportunityMatching"
import type { SkillEvidence, OpportunityLite } from "@/types/ecosystem"

export interface OpportunityItem {
  id: string
  title: string
  company: string
  location: string
  type: "Internship" | "Full-time"
  duration: string
  stipend: string
  skills: string[]
  preferred_skills: string[]
  domain: string
  experience_level: "entry" | "junior" | "mid" | "senior"
  deadline: string
  posted: string
  remote: boolean
  apply_url: string
  description: string
}

export interface StudentApplication {
  id: string
  opportunity_id: string
  student_id: string
  opportunity_title: string
  company: string
  status: "Applied" | "Under Review" | "Interviewing" | "Offered" | "Rejected"
  applied_date: string
  deadline: string
  notes?: string
  interview_details?: {
    date?: string
    round?: string
    mode?: string
  } | null
  created_at: string
  updated_at: string
}

const STORAGE_KEY_APPLICATIONS = "careeros_applications_v1"
const STORAGE_KEY_SAVED = "careeros_saved_opportunities_v1"

export const CATALOG_OPPORTUNITIES: OpportunityItem[] = [
  {
    id: "opp-1",
    title: "Machine Learning Intern",
    company: "Google",
    location: "Bangalore, India",
    type: "Internship",
    duration: "6 months",
    stipend: "₹80,000/mo",
    skills: ["Python", "TensorFlow", "SQL"],
    preferred_skills: ["PyTorch", "GCP", "Docker"],
    domain: "AI & Machine Learning",
    experience_level: "entry",
    deadline: "Dec 15, 2026",
    posted: "2 days ago",
    remote: false,
    apply_url: "https://careers.google.com/jobs/results/",
    description: "Work with engineering teams on deploying scalable ML models, evaluation benchmarks, and data pipelines.",
  },
  {
    id: "opp-2",
    title: "Data Science Intern",
    company: "Flipkart",
    location: "Bangalore, India",
    type: "Internship",
    duration: "3 months",
    stipend: "₹60,000/mo",
    skills: ["Python", "SQL", "Statistics"],
    preferred_skills: ["A/B Testing", "Pandas", "Scikit-learn"],
    domain: "Data Science",
    experience_level: "entry",
    deadline: "Dec 20, 2026",
    posted: "3 days ago",
    remote: true,
    apply_url: "https://www.flipkartcareers.com/",
    description: "Analyze user cohorts, run experimentation tests, and build automated feature sets for pricing.",
  },
  {
    id: "opp-3",
    title: "Research Scientist (Entry-level)",
    company: "Adobe AI",
    location: "Noida, India",
    type: "Full-time",
    duration: "Permanent",
    stipend: "₹18-25 LPA",
    skills: ["PyTorch", "NLP", "Python"],
    preferred_skills: ["Transformers", "HuggingFace", "CUDA"],
    domain: "AI & Machine Learning",
    experience_level: "junior",
    deadline: "Jan 10, 2027",
    posted: "1 week ago",
    remote: false,
    apply_url: "https://adobe.wd5.myworkdayjobs.com/external_experienced",
    description: "Conduct research in multimodal generation and foundation model adaptation for creative workflows.",
  },
  {
    id: "opp-4",
    title: "Analytics Engineer",
    company: "Zomato",
    location: "Gurgaon, India",
    type: "Full-time",
    duration: "Permanent",
    stipend: "₹14-18 LPA",
    skills: ["SQL", "Python", "BigQuery"],
    preferred_skills: ["dbt", "Airflow", "Tableau"],
    domain: "Data Engineering",
    experience_level: "junior",
    deadline: "Jan 5, 2027",
    posted: "5 days ago",
    remote: true,
    apply_url: "https://www.zomato.com/careers",
    description: "Build robust dimensional models, monitor data freshness pipelines, and empower business stakeholders.",
  },
  {
    id: "opp-5",
    title: "AI/ML Engineer",
    company: "Razorpay",
    location: "Bangalore, India",
    type: "Full-time",
    duration: "Permanent",
    stipend: "₹20-28 LPA",
    skills: ["Python", "MLOps", "AWS"],
    preferred_skills: ["Docker", "Kubernetes", "FastAPI"],
    domain: "AI & Machine Learning",
    experience_level: "junior",
    deadline: "Jan 15, 2027",
    posted: "1 week ago",
    remote: false,
    apply_url: "https://jobs.lever.co/razorpay",
    description: "Deliver risk assessment and transaction anomaly detection services with sub-50ms inference requirements.",
  },
  {
    id: "opp-6",
    title: "Data Analyst Intern",
    company: "CRED",
    location: "Bangalore, India",
    type: "Internship",
    duration: "2 months",
    stipend: "₹35,000/mo",
    skills: ["SQL", "Tableau", "Excel"],
    preferred_skills: ["Python", "Metabase"],
    domain: "Data Analytics",
    experience_level: "entry",
    deadline: "Dec 25, 2026",
    posted: "4 days ago",
    remote: true,
    apply_url: "https://cred.club/careers",
    description: "Craft weekly KPI dashboards and provide high-leverage data insights for loyalty product features.",
  },
]

export function getSavedOpportunityIds(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SAVED)
    return raw ? (JSON.parse(raw) as string[]) : ["opp-1"]
  } catch {
    return []
  }
}

export function toggleSaveOpportunity(id: string): string[] {
  const current = getSavedOpportunityIds()
  const updated = current.includes(id) ? current.filter(x => x !== id) : [...current, id]
  try {
    localStorage.setItem(STORAGE_KEY_SAVED, JSON.stringify(updated))
  } catch {
    // ignore
  }
  return updated
}

export async function fetchApplications(studentId: string): Promise<StudentApplication[]> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_APPLICATIONS)
    if (!raw) {
      const seeded: StudentApplication[] = [
        {
          id: "app-1",
          opportunity_id: "opp-1",
          student_id: studentId,
          opportunity_title: "Machine Learning Intern",
          company: "Google",
          status: "Under Review",
          applied_date: new Date(Date.now() - 86400000 * 3).toISOString().slice(0, 10),
          deadline: "Dec 15, 2026",
          notes: "Submitted tailored resume highlighting Sentiment Analysis API project.",
          interview_details: null,
          created_at: new Date(Date.now() - 86400000 * 3).toISOString(),
          updated_at: new Date(Date.now() - 86400000 * 3).toISOString(),
        }
      ]
      localStorage.setItem(STORAGE_KEY_APPLICATIONS, JSON.stringify(seeded))
      return seeded
    }
    const all = JSON.parse(raw) as StudentApplication[]
    return all.filter(a => a.student_id === studentId).sort((a, b) => b.applied_date.localeCompare(a.applied_date))
  } catch {
    return []
  }
}

export async function submitApplication(input: {
  opportunity: OpportunityItem
  student_id: string
  notes?: string
}): Promise<StudentApplication> {
  const all = await fetchApplications(input.student_id)
  const now = new Date().toISOString()

  const existing = all.find(a => a.opportunity_id === input.opportunity.id)
  if (existing) {
    return existing
  }

  const newApp: StudentApplication = {
    id: `app-${Date.now()}`,
    opportunity_id: input.opportunity.id,
    student_id: input.student_id,
    opportunity_title: input.opportunity.title,
    company: input.opportunity.company,
    status: "Applied",
    applied_date: now.slice(0, 10),
    deadline: input.opportunity.deadline,
    notes: input.notes || "Applied via CareerOS Opportunity Hub",
    interview_details: null,
    created_at: now,
    updated_at: now,
  }

  const raw = localStorage.getItem(STORAGE_KEY_APPLICATIONS)
  const fullList: StudentApplication[] = raw ? JSON.parse(raw) : []
  fullList.unshift(newApp)
  localStorage.setItem(STORAGE_KEY_APPLICATIONS, JSON.stringify(fullList))

  await createNotification({
    user_id: input.student_id,
    type: "opportunity_applied",
    title: `Application Recorded: ${input.opportunity.title}`,
    message: `Your application to ${input.opportunity.company} has been added to your tracker. Status: Applied.`,
    link: "/student/opportunities",
  })

  return newApp
}

export async function updateApplicationStatus(
  appId: string,
  patch: Partial<StudentApplication>
): Promise<void> {
  const raw = localStorage.getItem(STORAGE_KEY_APPLICATIONS)
  if (!raw) return
  const fullList = JSON.parse(raw) as StudentApplication[]
  const updated = fullList.map(a => a.id === appId ? { ...a, ...patch, updated_at: new Date().toISOString() } : a)
  localStorage.setItem(STORAGE_KEY_APPLICATIONS, JSON.stringify(updated))
}
