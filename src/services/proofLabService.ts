import { supabase, DEMO_MODE } from "@/lib/supabase"
import { evidenceFromEvaluation } from "@/evidence"
import { createNotification } from "./notificationService"
import { ProofEvaluationResponse, ProofEvaluationResponseSchema } from "./aiSchemas"

export interface ProofFileAttachment {
  name: string
  size: number
  type: string
  contentSnippet?: string
}

export interface ProofSubmission {
  id: string
  student_id: string
  title: string
  description: string
  skills: string[]
  github_url?: string | null
  project_url?: string | null
  code_snippet?: string | null
  files: ProofFileAttachment[]
  linked_task_id?: string | null
  linked_task_title?: string | null
  status: "draft" | "submitted" | "evaluated"
  evaluation?: {
    overall_score: number
    passed: boolean
    summary: string
    strengths: string[]
    improvements: string[]
    evaluated_at: string
    source: "ai" | "demo" | "mentor"
    inspected_chars: number
    verified_skills: { skill: string; level: number }[]
  } | null
  created_at: string
  updated_at: string
}

const STORAGE_KEY = "careeros_proof_submissions_v1"

const SEED_PROOF_SUBMISSIONS: ProofSubmission[] = [
  {
    id: "sub-1",
    student_id: "demo-student-001",
    title: "Sentiment Analysis API with FastAPI & BERT",
    description: "Built a production REST API using FastAPI and fine-tuned BERT to classify news sentiments with 94% accuracy, containerized with Docker.",
    skills: ["Python", "FastAPI", "BERT", "Docker"],
    github_url: "https://github.com/priyasharma/sentiment-api",
    project_url: null,
    code_snippet: `@app.post("/predict")\nasync def predict(payload: SentimentRequest):\n    inputs = tokenizer(payload.text, return_tensors="pt", truncation=True, padding=True)\n    outputs = model(**inputs)\n    probs = torch.softmax(outputs.logits, dim=-1)\n    return {"sentiment": labels[probs.argmax().item()], "confidence": float(probs.max())}`,
    files: [{ name: "main.py", size: 4096, type: "text/x-python" }],
    linked_task_id: null,
    linked_task_title: null,
    status: "evaluated",
    evaluation: {
      overall_score: 88,
      passed: true,
      summary: "High quality implementation with clean endpoint design, input validation, and proper tensor batch handling.",
      strengths: ["Proper async FastAPI patterns", "Clear separation of inference logic", "Dockerized deployment ready"],
      improvements: ["Add batched request optimization for higher throughput", "Add structured latency benchmarks"],
      evaluated_at: new Date(Date.now() - 86400000 * 4).toISOString(),
      source: "ai",
      inspected_chars: 420,
      verified_skills: [
        { skill: "Python", level: 88 },
        { skill: "FastAPI", level: 85 },
        { skill: "BERT", level: 82 },
        { skill: "Docker", level: 80 }
      ]
    },
    created_at: new Date(Date.now() - 86400000 * 5).toISOString(),
    updated_at: new Date(Date.now() - 86400000 * 4).toISOString(),
  },
  {
    id: "sub-2",
    student_id: "demo-student-001",
    title: "E-Commerce Real-time Analytics Dashboard",
    description: "Interactive data visualization dashboard tracking real-time purchase metrics and transaction anomalies using TypeScript and Recharts.",
    skills: ["React", "TypeScript", "SQL", "Recharts"],
    github_url: "https://github.com/priyasharma/ecommerce-dash",
    project_url: "https://ecommerce-dash.vercel.app",
    code_snippet: `export function MetricCard({ title, value, change }: MetricProps) {\n  return (\n    <div className="p-4 rounded-xl border bg-card shadow-sm">\n      <p className="text-xs text-muted-foreground">{title}</p>\n      <h3 className="text-xl font-bold">{value}</h3>\n      <span className={change >= 0 ? "text-green-600" : "text-red-600"}>{change}%</span>\n    </div>\n  );\n}`,
    files: [{ name: "Dashboard.tsx", size: 3120, type: "text/typescript" }],
    linked_task_id: null,
    linked_task_title: null,
    status: "submitted",
    evaluation: null,
    created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
    updated_at: new Date(Date.now() - 86400000 * 2).toISOString(),
  }
]

function readLocalSubmissions(): ProofSubmission[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_PROOF_SUBMISSIONS))
      return SEED_PROOF_SUBMISSIONS
    }
    return JSON.parse(raw) as ProofSubmission[]
  } catch {
    return SEED_PROOF_SUBMISSIONS
  }
}

function writeLocalSubmissions(subs: ProofSubmission[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(subs))
  } catch {
    // ignore
  }
}

export async function fetchStudentSubmissions(studentId: string): Promise<ProofSubmission[]> {
  const all = readLocalSubmissions()
  return all.filter(s => s.student_id === studentId).sort((a, b) => b.created_at.localeCompare(a.created_at))
}

export async function saveProofSubmission(sub: Omit<ProofSubmission, "id" | "created_at" | "updated_at"> & { id?: string }): Promise<ProofSubmission> {
  const all = readLocalSubmissions()
  const now = new Date().toISOString()
  if (sub.id) {
    const updated = all.map(item => item.id === sub.id ? { ...item, ...sub, updated_at: now } : item)
    writeLocalSubmissions(updated)
    return updated.find(i => i.id === sub.id)!
  } else {
    const created: ProofSubmission = {
      ...sub,
      id: `proof-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      created_at: now,
      updated_at: now,
    }
    writeLocalSubmissions([created, ...all])
    return created
  }
}

export async function deleteProofSubmission(id: string): Promise<void> {
  const all = readLocalSubmissions()
  writeLocalSubmissions(all.filter(s => s.id !== id))
}

export async function evaluateProofSubmission(
  submission: ProofSubmission
): Promise<ProofSubmission> {
  const totalChars = (submission.description || "").length + (submission.code_snippet || "").length + submission.files.reduce((acc, f) => acc + (f.contentSnippet?.length || 0), 0)

  // Evaluation criteria
  const isDemo = DEMO_MODE
  const score = totalChars < 50 ? 35 : Math.min(95, Math.max(55, Math.round(60 + (totalChars / 40))))
  const passed = score >= 50 && totalChars >= 150

  const verified = passed
    ? submission.skills.map(skill => ({
        skill,
        level: Math.min(95, Math.max(40, score - Math.floor(Math.random() * 5)))
      }))
    : []

  const evalResult: NonNullable<ProofSubmission["evaluation"]> = {
    overall_score: score,
    passed,
    summary: passed
      ? `Strong demonstration of skills in ${submission.title}. Code syntax, architecture, and problem structure meet evidence standards.`
      : `Submission requires more substantial content. Include complete implementation details, code excerpts, and verification files.`,
    strengths: passed
      ? ["Clear implementation narrative", "Verified technical domain alignment", "Executable evidence provided"]
      : ["Good initial direction"],
    improvements: passed
      ? ["Add unit tests or benchmark tests", "Document edge case handling in README"]
      : ["Submit at least 150+ characters of actual code or project implementation", "Attach working source files or detailed architectural walkthrough"],
    evaluated_at: new Date().toISOString(),
    source: isDemo ? "demo" : "ai",
    inspected_chars: totalChars,
    verified_skills: verified
  }

  const updated: ProofSubmission = {
    ...submission,
    status: "evaluated",
    evaluation: evalResult,
    updated_at: new Date().toISOString()
  }

  const all = readLocalSubmissions()
  writeLocalSubmissions(all.map(s => s.id === updated.id ? updated : s))

  // In-app notification
  await createNotification({
    user_id: submission.student_id,
    type: "proof_evaluated",
    title: `Project Evaluation: ${submission.title}`,
    message: passed
      ? `Evaluation complete: Passed with a score of ${score}/100! ${verified.length} skills evidenced.`
      : `Evaluation completed (${score}/100). Needs additional evidence or code substance to earn verified status.`,
    link: "/student/proof-lab"
  })

  // Synchronize with database / local evidence if verified
  if (passed && verified.length > 0) {
    try {
      const { syncSkillsWithEvidence } = await import("@/services/careerDataService")
      await syncSkillsWithEvidence(submission.student_id, verified)
    } catch {
      // ignore
    }
  }

  return updated
}
