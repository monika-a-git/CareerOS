import { supabase, DEMO_MODE } from "@/lib/supabase"
import {
  AssessmentEvaluationResponse,
  AssessmentEvaluationResponseSchema,
  AssessmentGenerationResponseSchema,
  AssessmentQuestionItem,
  CareerDiscoveryResponseSchema,
  CareerRecommendationItem,
  DataSource,
  JobDescriptionAnalysisResult,
  JobDescriptionAnalysisSchema,
  MentorMatchRecommendation,
  MentorMatchingResponseSchema,
  RoadmapAdaptationProposal,
  RoadmapAdaptationProposalSchema,
  RoadmapGenerationResponse,
  RoadmapGenerationResponseSchema,
  SkillGapItem,
  SkillGapResponseSchema,
} from "./aiSchemas"
import type { z } from "zod"

export interface AIResult<T> {
  data: T
  source: DataSource
  notice?: string
}

export interface StudentContextProfile {
  fullName: string
  college?: string | null
  degree?: string | null
  branch?: string | null
  academicYear?: string | null
  weeklyHours?: number | null
  learningStyle?: string | null
  targetCareer?: string | null
  goals?: string
  domains?: string[]
  skills: {
    name: string
    level: number // 1-5 or 0-100 normalized
    source: "self_reported" | "assessment_verified" | "project_evidenced"
  }[]
  projects?: { title: string; tech_stack: string[] }[]
}

// Client-side rate limit guard (max 30 calls/min)
const callTimestamps: number[] = []
function assertClientRateLimit() {
  const now = Date.now()
  while (callTimestamps.length > 0 && now - callTimestamps[0] > 60_000) {
    callTimestamps.shift()
  }
  if (callTimestamps.length >= 30) {
    throw new Error("Too many AI requests. Please wait a moment before trying again.")
  }
  callTimestamps.push(now)
}

async function invokeBackendAI<T>(
  action: string,
  payload: Record<string, unknown>,
  schema: z.ZodType<T>
): Promise<{ data: T; source: "ai" } | null> {
  assertClientRateLimit()
  if (DEMO_MODE) return null

  try {
    const customUrl = import.meta.env.VITE_AI_BACKEND_URL
    let rawResponse: unknown = null

    if (customUrl) {
      const { data: sessionData } = await supabase.auth.getSession()
      const token = sessionData.session?.access_token
      const res = await fetch(customUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ action, payload }),
      })
      if (!res.ok) return null
      const json = await res.json()
      rawResponse = json?.data ?? json
    } else {
      const { data, error } = await supabase.functions.invoke("careeros-ai", {
        body: { action, payload },
      })
      if (error || !data?.data) return null
      rawResponse = data.data
    }

    const parsed = schema.safeParse(rawResponse)
    if (!parsed.success) {
      console.warn("[CareerOS AI] Schema validation failed, falling back to demo:", parsed.error.flatten())
      return null
    }
    return { data: parsed.data, source: "ai" }
  } catch (err) {
    console.warn("[CareerOS AI] Backend call failed, using demo fallback:", err)
    return null
  }
}

// ---------- 1. CAREER DISCOVERY ----------
export async function generateCareerDiscovery(
  profile: StudentContextProfile
): Promise<AIResult<CareerRecommendationItem[]>> {
  const live = await invokeBackendAI(
    "career_discovery",
    { profile },
    CareerDiscoveryResponseSchema
  )
  if (live) {
    return { data: live.data.recommendations, source: "ai" }
  }

  const skillNames = profile.skills.map((s) => s.name)
  const has = (kw: string) => skillNames.some((s) => s.toLowerCase().includes(kw.toLowerCase()))

  const catalog: CareerRecommendationItem[] = [
    {
      career_title: "AI/ML Engineer",
      description:
        "Design, train, and deploy machine learning and LLM-powered systems in production environments.",
      compatibility_score: has("Python") ? (has("TensorFlow") || has("PyTorch") ? 93 : 86) : 74,
      explanation: `Matched based on your ${profile.branch ?? "technical"} background${
        skillNames.length ? ` and skills in ${skillNames.slice(0, 3).join(", ")}` : ""
      }. High alignment with analytical problem solving and modern AI engineering demand.`,
      required_skills: ["Python", "SQL", "Machine Learning", "PyTorch", "Statistics", "MLOps", "Docker"],
      existing_skills: skillNames.filter((s) =>
        ["python", "sql", "tensorflow", "pytorch", "pandas", "numpy", "git"].includes(s.toLowerCase())
      ),
      missing_skills: ["PyTorch", "MLOps", "Docker", "System Design"].filter(
        (m) => !skillNames.some((s) => s.toLowerCase() === m.toLowerCase())
      ),
      responsibilities: [
        "Build and evaluate supervised, unsupervised, and deep learning models",
        "Design reproducible data & feature engineering pipelines",
        "Deploy, monitor, and optimize inference APIs for latency and accuracy",
      ],
      growth_opportunities: "Rapid progression to Senior ML Engineer, Staff AI Architect, or Applied AI Lead.",
      entry_level_roles: ["ML Intern", "Junior ML Engineer", "Associate AI Developer"],
    },
    {
      career_title: "Data Scientist",
      description:
        "Transform complex datasets into predictive models, experiments, and actionable product insights.",
      compatibility_score: has("SQL") || has("Python") ? 88 : 72,
      explanation: `Strong fit for ${profile.degree ?? "your degree"} with emphasis on experimentation, statistical modeling, and data storytelling.`,
      required_skills: ["Python", "SQL", "Statistics", "Pandas", "A/B Testing", "Data Visualization"],
      existing_skills: skillNames.filter((s) =>
        ["python", "sql", "pandas", "numpy", "tableau", "powerbi"].includes(s.toLowerCase())
      ),
      missing_skills: ["A/B Testing", "Statistics", "Data Visualization"].filter(
        (m) => !skillNames.some((s) => s.toLowerCase() === m.toLowerCase())
      ),
      responsibilities: [
        "Conduct exploratory data analysis and hypothesis testing",
        "Design A/B tests and causal inference studies for product teams",
        "Communicate findings via executive dashboards and clear narratives",
      ],
      growth_opportunities: "Advance to Senior Data Scientist, Staff Analytics Lead, or Head of Data.",
      entry_level_roles: ["Data Science Intern", "Junior Data Scientist", "Product Analyst"],
    },
    {
      career_title: "Full Stack Developer",
      description:
        "Architect and ship end-to-end web applications across frontend interfaces, APIs, and databases.",
      compatibility_score: has("React") || has("TypeScript") || has("JavaScript") ? 91 : 76,
      explanation: `Evaluated against your software engineering fundamentals${
        has("React") ? " and existing React/web experience" : ""
      }. Versatile path with abundant internship and entry-level openings.`,
      required_skills: ["TypeScript", "React", "Node.js", "SQL", "System Design", "Docker", "Git"],
      existing_skills: skillNames.filter((s) =>
        ["javascript", "typescript", "react", "node.js", "sql", "git"].includes(s.toLowerCase())
      ),
      missing_skills: ["TypeScript", "System Design", "Docker"].filter(
        (m) => !skillNames.some((s) => s.toLowerCase() === m.toLowerCase())
      ),
      responsibilities: [
        "Build responsive, accessible frontend components with React & TypeScript",
        "Design REST/GraphQL APIs and relational database schemas",
        "Write automated tests and maintain CI/CD deployment pipelines",
      ],
      growth_opportunities: "Grow into Senior Full Stack Engineer, Tech Lead, or Engineering Manager.",
      entry_level_roles: ["Software Engineer Intern", "Junior Full Stack Developer", "Frontend Engineer"],
    },
    {
      career_title: "Product Manager",
      description:
        "Define product strategy, prioritize user problems, and collaborate with engineering and design to ship impact.",
      compatibility_score: 75,
      explanation: `Combines your technical literacy with strategic thinking and cross-functional communication goals.`,
      required_skills: ["Product Strategy", "SQL", "User Research", "Roadmapping", "Analytics", "Wireframing"],
      existing_skills: skillNames.filter((s) => ["sql", "figma", "python"].includes(s.toLowerCase())),
      missing_skills: ["User Research", "Roadmapping", "Product Strategy", "A/B Testing"],
      responsibilities: [
        "Conduct user interviews and synthesize customer pain points",
        "Write PRDs, define success metrics, and prioritize the backlog",
        "Partner with engineering, design, and GTM teams through launch",
      ],
      growth_opportunities: "Progress from Associate PM to PM, Group PM, and VP of Product.",
      entry_level_roles: ["APM Intern", "Associate Product Manager", "Product Analyst"],
    },
  ]

  // Sort by compatibility descending
  catalog.sort((a, b) => b.compatibility_score - a.compatibility_score)
  return {
    data: catalog,
    source: "demo",
    notice: "Demo Fallback: Connect Gemini via Supabase Edge Function for live personalized AI discovery.",
  }
}

// ---------- 2. ADAPTIVE SKILL ASSESSMENT ----------
export async function generateAdaptiveAssessment(
  careerTitle: string,
  profile: StudentContextProfile
): Promise<AIResult<{ career_title: string; duration_minutes: number; questions: AssessmentQuestionItem[] }>> {
  const live = await invokeBackendAI(
    "generate_assessment",
    { careerTitle, context: profile },
    AssessmentGenerationResponseSchema
  )
  if (live) {
    return { data: live.data, source: "ai" }
  }

  const lower = careerTitle.toLowerCase()
  const isML = lower.includes("ml") || lower.includes("data") || lower.includes("ai")
  const isPM = lower.includes("product")

  const questions: AssessmentQuestionItem[] = isML
    ? [
        {
          question_index: 1,
          question_type: "mcq",
          skill_tag: "Python",
          difficulty: "easy",
          prompt: "Which Python data structure provides O(1) average-time membership lookups?",
          options: ["list", "tuple", "set", "deque"],
          correct_answer: "set",
          explanation: "Python sets use a hash table under the hood, giving O(1) average lookup time.",
        },
        {
          question_index: 2,
          question_type: "mcq",
          skill_tag: "Machine Learning",
          difficulty: "medium",
          prompt: "Your model achieves 99% training accuracy but 64% validation accuracy. Which technique directly addresses this?",
          options: [
            "Increase model depth and parameters",
            "Apply L2 regularization, dropout, or collect more training data",
            "Remove the validation set",
            "Increase the learning rate 10x",
          ],
          correct_answer: "Apply L2 regularization, dropout, or collect more training data",
          explanation: "High training accuracy with low validation accuracy indicates overfitting; regularization and more data reduce variance.",
        },
        {
          question_index: 3,
          question_type: "scenario",
          skill_tag: "SQL",
          difficulty: "medium",
          prompt: "You need to compute each user's 7-day rolling average of purchases in SQL without collapsing rows. Which SQL feature should you use?",
          options: [
            "GROUP BY user_id",
            "Window function: AVG(amount) OVER (PARTITION BY user_id ORDER BY created_at ROWS BETWEEN 6 PRECEDING AND CURRENT ROW)",
            "DISTINCT ON (user_id)",
            "HAVING COUNT(*) > 7",
          ],
          correct_answer: "Window function: AVG(amount) OVER (PARTITION BY user_id ORDER BY created_at ROWS BETWEEN 6 PRECEDING AND CURRENT ROW)",
          explanation: "SQL window functions compute aggregates over a sliding frame while preserving individual rows.",
        },
        {
          question_index: 4,
          question_type: "conceptual",
          skill_tag: "Statistics",
          difficulty: "medium",
          prompt: "Explain the difference between Precision and Recall, and give one real-world scenario where Recall is more critical than Precision.",
          options: [],
          correct_answer: "Precision = TP/(TP+FP), Recall = TP/(TP+FN). Recall is critical in cancer screening or fraud detection where missing a positive case (false negative) is costly.",
          explanation: "Evaluating trade-offs between false positives and false negatives is essential in applied ML.",
        },
        {
          question_index: 5,
          question_type: "coding",
          skill_tag: "Python",
          difficulty: "hard",
          prompt: "Write a Python function `normalize(nums)` that performs min-max scaling on a list of numbers into [0, 1], safely handling the case where all elements are equal.",
          options: [],
          correct_answer: "def normalize(nums):\n    if not nums: return []\n    mn, mx = min(nums), max(nums)\n    if mx == mn: return [0.0 for _ in nums]\n    return [(x - mn) / (mx - mn) for x in nums]",
          explanation: "Handling zero-division when max == min prevents runtime NaN/ZeroDivisionError bugs in feature pipelines.",
        },
      ]
    : isPM
    ? [
        {
          question_index: 1,
          question_type: "mcq",
          skill_tag: "Product Strategy",
          difficulty: "easy",
          prompt: "Which metric best measures whether users find ongoing value in a SaaS product?",
          options: ["Page views", "Day-30 Retention", "Total signups", "App store downloads"],
          correct_answer: "Day-30 Retention",
          explanation: "Retention measures sustained value delivery rather than top-of-funnel vanity metrics.",
        },
        {
          question_index: 2,
          question_type: "scenario",
          skill_tag: "Analytics",
          difficulty: "medium",
          prompt: "Checkout conversion dropped 12% overnight after a release. What is your first step?",
          options: [
            "Launch a marketing campaign",
            "Segment the drop by platform/browser/release version and check error logs",
            "Redesign the entire checkout flow",
            "Wait two weeks for statistical significance",
          ],
          correct_answer: "Segment the drop by platform/browser/release version and check error logs",
          explanation: "Isolating the regression by segment and telemetry pinpoints root causes rapidly.",
        },
        {
          question_index: 3,
          question_type: "conceptual",
          skill_tag: "Roadmapping",
          difficulty: "medium",
          prompt: "How do you prioritize between a high-revenue enterprise feature request and reducing onboarding friction for new self-serve users?",
          options: [],
          correct_answer: "Evaluate both using RICE/ICE (Reach, Impact, Confidence, Effort) aligned to the quarter's North Star goal, quantifying revenue vs. activation lift.",
          explanation: "Structured prioritization frameworks make trade-offs transparent and aligned with strategy.",
        },
        {
          question_index: 4,
          question_type: "mcq",
          skill_tag: "SQL",
          difficulty: "medium",
          prompt: "Which SQL clause filters groups after aggregation?",
          options: ["WHERE", "HAVING", "ORDER BY", "DISTINCT"],
          correct_answer: "HAVING",
          explanation: "WHERE filters rows before grouping; HAVING filters aggregated groups.",
        },
      ]
    : [
        {
          question_index: 1,
          question_type: "mcq",
          skill_tag: "TypeScript",
          difficulty: "easy",
          prompt: "Why is `unknown` preferred over `any` in TypeScript?",
          options: [
            "unknown runs faster at runtime",
            "unknown forces type narrowing before using properties or calling methods",
            "unknown disables all type checking",
            "any is deprecated in ES2020",
          ],
          correct_answer: "unknown forces type narrowing before using properties or calling methods",
          explanation: "unknown preserves type safety by requiring explicit checks before operations.",
        },
        {
          question_index: 2,
          question_type: "mcq",
          skill_tag: "React",
          difficulty: "medium",
          prompt: "What is the primary purpose of the dependency array in React's `useEffect`?",
          options: [
            "To style the component",
            "To control when the effect re-runs based on reactive value changes",
            "To cache JSX elements globally",
            "To replace React Router",
          ],
          correct_answer: "To control when the effect re-runs based on reactive value changes",
          explanation: "React compares dependencies with Object.is to decide whether to re-run the effect.",
        },
        {
          question_index: 3,
          question_type: "scenario",
          skill_tag: "System Design",
          difficulty: "medium",
          prompt: "An API endpoint serving user dashboards takes 2.5s due to repeated identical read queries. What is the highest-leverage first optimization?",
          options: [
            "Rewrite the frontend in WebAssembly",
            "Add database indexes on filter/join columns and introduce a short-TTL cache",
            "Switch from HTTPS to HTTP",
            "Increase client-side polling frequency",
          ],
          correct_answer: "Add database indexes on filter/join columns and introduce a short-TTL cache",
          explanation: "Proper indexing + read caching typically cuts read latency by an order of magnitude.",
        },
        {
          question_index: 4,
          question_type: "conceptual",
          skill_tag: "SQL",
          difficulty: "medium",
          prompt: "Explain why Row Level Security (RLS) in PostgreSQL is stronger than checking user ownership only in frontend React code.",
          options: [],
          correct_answer: "Frontend checks can be bypassed via direct API calls; RLS enforces authorization inside the database engine for every query.",
          explanation: "Defense-in-depth requires server/database-enforced authorization.",
        },
        {
          question_index: 5,
          question_type: "coding",
          skill_tag: "JavaScript",
          difficulty: "hard",
          prompt: "Write a debounce function `debounce(fn, delayMs)` in TypeScript/JavaScript that delays invoking `fn` until `delayMs` has elapsed since the last call.",
          options: [],
          correct_answer: "function debounce(fn, delayMs) {\n  let timer;\n  return (...args) => {\n    clearTimeout(timer);\n    timer = setTimeout(() => fn(...args), delayMs);\n  };\n}",
          explanation: "Clearing the previous timer on each call ensures only the trailing invocation executes.",
        },
      ]

  return {
    data: {
      career_title: careerTitle,
      duration_minutes: 15,
      questions,
    },
    source: "demo",
    notice: "Demo Fallback: Adaptive questions generated locally. Configure Gemini backend for live dynamic generation.",
  }
}

// ---------- 3. EVALUATE ASSESSMENT ----------
export async function evaluateAssessment(
  careerTitle: string,
  questions: AssessmentQuestionItem[],
  answers: Record<number, string>
): Promise<AIResult<AssessmentEvaluationResponse>> {
  const submissions = questions.map((q) => ({
    question_index: q.question_index,
    question_type: q.question_type,
    skill_tag: q.skill_tag,
    prompt: q.prompt,
    correct_answer: q.correct_answer,
    user_answer: answers[q.question_index] ?? "",
  }))

  const live = await invokeBackendAI(
    "evaluate_assessment",
    { careerTitle, submissions },
    AssessmentEvaluationResponseSchema
  )
  if (live) {
    return { data: live.data, source: "ai" }
  }

  // Deterministic smart evaluator for demo fallback
  const skillBuckets: Record<string, number[]> = {}
  const question_feedback = questions.map((q) => {
    const userAns = (answers[q.question_index] ?? "").trim()
    let score = 0
    let is_correct = false
    let feedback = ""

    if (q.question_type === "mcq" || q.question_type === "scenario") {
      is_correct = userAns.toLowerCase() === q.correct_answer.toLowerCase()
      score = is_correct ? 100 : 0
      feedback = is_correct
        ? `Correct! ${q.explanation}`
        : `Incorrect. Expected: "${q.correct_answer}". ${q.explanation}`
    } else {
      // Conceptual / coding heuristic check
      const keywords = q.correct_answer
        .toLowerCase()
        .split(/[^a-z0-9_]+/)
        .filter((w) => w.length >= 4)
      const uniqueKw = Array.from(new Set(keywords)).slice(0, 8)
      const matched = uniqueKw.filter((kw) => userAns.toLowerCase().includes(kw))
      const ratio = uniqueKw.length > 0 ? matched.length / Math.min(uniqueKw.length, 4) : 0
      score = userAns.length < 15 ? 10 : Math.min(100, Math.round(35 + ratio * 65))
      is_correct = score >= 65
      feedback = is_correct
        ? `Strong response covering key concepts (${matched.slice(0, 3).join(", ") || "core logic"}). ${q.explanation}`
        : `Partial answer. Key concepts to strengthen: ${uniqueKw.slice(0, 4).join(", ")}. ${q.explanation}`
    }

    if (!skillBuckets[q.skill_tag]) skillBuckets[q.skill_tag] = []
    skillBuckets[q.skill_tag].push(score)

    return {
      question_index: q.question_index,
      is_correct,
      score,
      feedback,
    }
  })

  const skill_scores: Record<string, number> = {}
  for (const [skill, scores] of Object.entries(skillBuckets)) {
    skill_scores[skill] = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
  }

  const overall_score = Math.round(
    question_feedback.reduce((acc, q) => acc + q.score, 0) / Math.max(1, question_feedback.length)
  )

  const strengths = Object.entries(skill_scores)
    .filter(([, v]) => v >= 70)
    .map(([k]) => k)
  const weaknesses = Object.entries(skill_scores)
    .filter(([, v]) => v < 70)
    .map(([k]) => k)

  return {
    data: {
      overall_score,
      skill_scores,
      strengths: strengths.length ? strengths : ["Foundational Problem Solving"],
      weaknesses: weaknesses.length ? weaknesses : ["Advanced System Optimization"],
      summary: `You scored ${overall_score}% on the ${careerTitle} assessment. ${
        strengths.length ? `Demonstrated strength in ${strengths.join(", ")}. ` : ""
      }${weaknesses.length ? `Focus next on ${weaknesses.join(", ")}.` : "Strong performance across all tested areas."}`,
      question_feedback,
    },
    source: "demo",
    notice: "Demo Fallback: Scored locally with rubric heuristics. Connect Gemini backend for deep AI code/concept grading.",
  }
}

// ---------- 4. SKILL-GAP ANALYSIS ----------
export async function generateSkillGapAnalysis(
  careerTitle: string,
  profile: StudentContextProfile,
  latestSkillScores?: Record<string, number>
): Promise<AIResult<SkillGapItem[]>> {
  const live = await invokeBackendAI(
    "analyze_skill_gaps",
    { careerTitle, skills: profile.skills, assessmentResult: latestSkillScores },
    SkillGapResponseSchema
  )
  if (live) {
    return { data: live.data.gaps, source: "ai" }
  }

  const lower = careerTitle.toLowerCase()
  const requiredMap: Record<string, { req: number; action: string }> = lower.includes("ml") || lower.includes("data")
    ? {
        Python: { req: 85, action: "Build 2 data pipelines & practice clean Python OOP" },
        SQL: { req: 80, action: "Master window functions, CTEs, and query optimization" },
        "Machine Learning": { req: 80, action: "Implement end-to-end supervised/unsupervised models with scikit-learn" },
        PyTorch: { req: 75, action: "Train and fine-tune neural networks in PyTorch" },
        Statistics: { req: 75, action: "Review hypothesis testing, Bayes theorem, and A/B testing" },
        MLOps: { req: 65, action: "Containerize an inference API with Docker & FastAPI" },
      }
    : lower.includes("product")
    ? {
        "Product Strategy": { req: 85, action: "Write 2 teardown case studies for leading SaaS apps" },
        SQL: { req: 70, action: "Practice funnel and cohort retention queries in SQL" },
        "User Research": { req: 80, action: "Run 5 structured user interviews and synthesize insights" },
        Roadmapping: { req: 80, action: "Create a RICE-prioritized quarterly roadmap" },
        Analytics: { req: 75, action: "Define North Star & guardrail metrics for a feature" },
      }
    : {
        TypeScript: { req: 85, action: "Build strictly typed React + API schemas with Zod" },
        React: { req: 85, action: "Master hooks, state architecture, and accessible UI patterns" },
        "Node.js": { req: 75, action: "Build REST APIs with authentication and validation" },
        SQL: { req: 75, action: "Design normalized PostgreSQL schemas with RLS & indexes" },
        "System Design": { req: 70, action: "Study caching, queues, rate limiting, and scaling patterns" },
        Docker: { req: 65, action: "Containerize full-stack services with Docker Compose" },
      }

  const gaps: SkillGapItem[] = Object.entries(requiredMap).map(([skillName, cfg]) => {
    const assessedScore = latestSkillScores?.[skillName]
    const profileMatch = profile.skills.find((s) => s.name.toLowerCase() === skillName.toLowerCase())
    const projectMatch = profile.projects?.some((p) =>
      p.tech_stack.some((t) => t.toLowerCase() === skillName.toLowerCase())
    )

    let current = 15
    let source: SkillGapItem["source"] = "self_reported"

    if (typeof assessedScore === "number") {
      current = assessedScore
      source = "assessment_verified"
    } else if (projectMatch) {
      current = Math.max(profileMatch ? profileMatch.level * 18 : 65, 65)
      source = "project_evidenced"
    } else if (profileMatch) {
      current = profileMatch.level <= 5 ? profileMatch.level * 18 : profileMatch.level
      source = profileMatch.source
    }

    const gap = Math.max(0, cfg.req - current)
    const priority: SkillGapItem["priority"] =
      gap >= 45 ? "critical" : gap >= 25 ? "high" : gap >= 10 ? "medium" : "low"

    return {
      skill_name: skillName,
      current_level: Math.round(current),
      required_level: cfg.req,
      gap_score: Math.round(gap),
      priority,
      source,
      learning_action: cfg.action,
    }
  })

  gaps.sort((a, b) => b.gap_score - a.gap_score)
  return {
    data: gaps,
    source: "demo",
    notice: "Demo Fallback: Computed locally from your profile, projects, and assessment scores.",
  }
}

// ---------- 5. JOB DESCRIPTION ANALYZER ----------
export async function fetchJobDescriptionFromUrl(url: string): Promise<{ ok: boolean; text?: string; error?: string }> {
  if (DEMO_MODE) {
    return {
      ok: false,
      error: "Live URL fetching requires the CareerOS backend Edge Function. Please paste the job description text directly below.",
    }
  }
  try {
    const { data, error } = await supabase.functions.invoke("careeros-ai", {
      body: { action: "fetch_jd_url", payload: { url } },
    })
    if (error) return { ok: false, error: "Could not fetch URL automatically. Please paste the job description text." }
    return data
  } catch {
    return { ok: false, error: "URL fetch failed. Please paste the job description text directly." }
  }
}

export async function analyzeJobDescription(
  rawText: string,
  company: string,
  jobTitle: string,
  profile: StudentContextProfile
): Promise<AIResult<JobDescriptionAnalysisResult>> {
  const live = await invokeBackendAI(
    "analyze_jd",
    { rawText, company, jobTitle, skills: profile.skills },
    JobDescriptionAnalysisSchema
  )
  if (live) {
    return { data: live.data, source: "ai" }
  }

  // Intelligent keyword extraction fallback
  const knownSkills = [
    "Python", "TypeScript", "JavaScript", "React", "Node.js", "SQL", "PostgreSQL",
    "Docker", "Kubernetes", "AWS", "GCP", "PyTorch", "TensorFlow", "scikit-learn",
    "Pandas", "NumPy", "FastAPI", "Git", "MLOps", "System Design", "Statistics",
    "A/B Testing", "Figma", "Product Strategy", "Java", "Go", "GraphQL", "CI/CD",
  ]
  const textLower = rawText.toLowerCase()
  const detected = knownSkills.filter((k) => textLower.includes(k.toLowerCase()))
  const required_skills = detected.length ? detected.slice(0, 6) : ["Python", "SQL", "Git", "Problem Solving"]
  const preferred_skills = detected.length > 6 ? detected.slice(6, 10) : ["Docker", "Cloud (AWS/GCP)", "CI/CD"]

  const studentSkillNames = profile.skills.map((s) => s.name.toLowerCase())
  const matched_skills = required_skills.filter((s) => studentSkillNames.includes(s.toLowerCase()))
  const missing_skills = required_skills.filter((s) => !studentSkillNames.includes(s.toLowerCase()))
  const match_estimate = Math.round((matched_skills.length / Math.max(1, required_skills.length)) * 100)

  const lines = rawText
    .split(/\n|\./)
    .map((l) => l.trim())
    .filter((l) => l.length > 25)
  const responsibilities = lines.slice(0, 3).length
    ? lines.slice(0, 3)
    : ["Collaborate with cross-functional teams to design and ship features", "Write clean, tested, maintainable code"]

  return {
    data: {
      company: company || "Target Company",
      job_title: jobTitle || "Target Role",
      required_skills,
      preferred_skills,
      responsibilities,
      qualifications: ["Bachelor's degree in CS or related field (or equivalent practical projects)", "Strong foundation in data structures & algorithms"],
      match_estimate,
      matched_skills,
      missing_skills,
      priorities: missing_skills.map((skill, idx) => ({
        skill,
        priority: idx === 0 ? "critical" : idx === 1 ? "high" : "medium",
        reason: `Explicitly required in ${jobTitle || "this role"} description and missing from your verified skills.`,
      })),
      recommended_actions: missing_skills.length
        ? missing_skills.map((s) => `Complete a focused mini-project using ${s} and add it to Career Proof Lab`)
        : ["Tailor your resume bullets to highlight measurable impact in your matched skills", "Apply and prepare for role-specific technical interviews"],
      roadmap_modifications: missing_skills.slice(0, 3).map((s) => ({
        action: "add_task" as const,
        title: `Bridge JD Gap: ${s} Applied Practice`,
        reason: `Required by ${company || "target"} (${jobTitle || "role"})`,
        skill: s,
        task_type: "Build" as const,
        duration_minutes: 120,
      })),
    },
    source: "demo",
    notice: "Demo Fallback: Extracted requirements locally. Connect Gemini backend for deep semantic JD parsing.",
  }
}

// ---------- 6. AI CAREER ROADMAP GENERATION ----------
export async function generateCareerRoadmap(
  careerTitle: string,
  profile: StudentContextProfile,
  gaps: SkillGapItem[],
  jobDescriptions: { company?: string | null; job_title?: string | null; missing_skills: string[] }[]
): Promise<AIResult<RoadmapGenerationResponse>> {
  const live = await invokeBackendAI(
    "generate_roadmap",
    {
      careerTitle,
      weeklyHours: profile.weeklyHours ?? 10,
      gaps,
      profile,
      jobDescriptions,
    },
    RoadmapGenerationResponseSchema
  )
  if (live) {
    return { data: live.data, source: "ai" }
  }

  const weeklyHours = profile.weeklyHours ?? 10
  const topGaps = gaps.slice(0, 4).map((g) => g.skill_name)
  const jdExtras = jobDescriptions.flatMap((j) => j.missing_skills).slice(0, 2)
  const focusSkills = Array.from(new Set([...topGaps, ...jdExtras, "Interview Prep"]))
  const avgCurrent = gaps.length
    ? Math.round(gaps.reduce((a, g) => a + g.current_level, 0) / gaps.length)
    : 52

  const roadmap: RoadmapGenerationResponse = {
    career_title: careerTitle,
    title: `${careerTitle} Personalized Roadmap`,
    duration_weeks: 8,
    starting_level: avgCurrent >= 65 ? "Intermediate" : "Beginner",
    readiness_estimate: avgCurrent,
    target_skills: focusSkills,
    objectives: [
      `Close critical skill gaps in ${focusSkills.slice(0, 3).join(", ")}`,
      `Build 2 verifiable portfolio projects in Career Proof Lab`,
      `Reach 85%+ readiness for ${careerTitle} interviews & applications`,
    ],
    phases: [
      {
        phase_index: 1,
        title: "Phase 1: Foundations & Gap Closure",
        description: "Establish core fluency in your highest-priority missing fundamentals.",
        objectives: [`Master core syntax & mental models for ${focusSkills[0] ?? "core tools"}`],
        target_skills: focusSkills.slice(0, 2),
        milestone_title: "Foundations Verified",
        milestone_description: "Pass foundational skill check and complete first practice exercises.",
        weeks: [
          {
            week_number: 1,
            theme: `${focusSkills[0] ?? "Core"} Fundamentals`,
            objectives: [`Understand core workflows in ${focusSkills[0] ?? "target stack"}`, "Set up clean local dev workflow"],
            skills: [focusSkills[0] ?? "Core Programming"],
            checkpoint: "Complete 3 guided exercises with clean documentation.",
            estimated_hours: weeklyHours,
            tasks: [
              {
                task_index: 1,
                title: `Study ${focusSkills[0] ?? "Core"} official guide & patterns`,
                description: "Work through foundational concepts and take structured notes.",
                task_type: "Learn",
                duration_minutes: 120,
                difficulty: "Beginner",
                resources: [{ title: "Official Documentation (Unverified — search docs)", url: null, verified: false, note: "Unverified link placeholder" }],
                completion_criteria: "Summarize 5 key concepts in your roadmap notes.",
              },
              {
                task_index: 2,
                title: `Hands-on drills: ${focusSkills[0] ?? "Core"} exercises`,
                description: "Solve 6 focused problems targeting common pitfalls.",
                task_type: "Practice",
                duration_minutes: 150,
                difficulty: "Beginner",
                resources: [{ title: "Practice Problem Set", url: null, verified: false }],
                completion_criteria: "All 6 exercises passing local test cases.",
              },
            ],
          },
          {
            week_number: 2,
            theme: `${focusSkills[1] ?? "Data & Tooling"} Deep Dive`,
            objectives: [`Apply ${focusSkills[1] ?? "SQL & Data"} in realistic scenarios`],
            skills: [focusSkills[1] ?? "SQL"],
            checkpoint: "Pass Week 2 skill self-check.",
            estimated_hours: weeklyHours,
            tasks: [
              {
                task_index: 1,
                title: `Deep-dive into ${focusSkills[1] ?? "SQL"} workflows`,
                description: "Focus on real-world query/pipeline patterns and edge cases.",
                task_type: "Learn",
                duration_minutes: 120,
                difficulty: "Intermediate",
                resources: [{ title: "Reference Guide (Unverified)", url: null, verified: false }],
                completion_criteria: "Complete structured summary & cheat sheet.",
              },
              {
                task_index: 2,
                title: "Diagnostic Checkpoint Quiz",
                description: "Retake Career Intelligence assessment to verify skill gain.",
                task_type: "Assess",
                duration_minutes: 30,
                difficulty: "Intermediate",
                resources: [],
                completion_criteria: "Achieve >= 70% on tested skill tag.",
              },
            ],
          },
        ],
      },
      {
        phase_index: 2,
        title: "Phase 2: Core Engineering & Applied Build",
        description: "Translate theory into production-grade code and architecture.",
        objectives: ["Build an end-to-end capstone project", "Practice debugging & testing"],
        target_skills: focusSkills.slice(1, 4),
        milestone_title: "Capstone Project Shipped",
        milestone_description: "Publish a documented repository with README and tests.",
        weeks: [
          {
            week_number: 3,
            theme: "Architecture & Scoping",
            objectives: ["Design project architecture and data flow"],
            skills: focusSkills.slice(0, 3),
            checkpoint: "Approved architecture doc & repo initialized.",
            estimated_hours: weeklyHours,
            tasks: [
              {
                task_index: 1,
                title: `Scope ${careerTitle} Capstone Project`,
                description: "Define problem statement, metrics, and tech stack.",
                task_type: "Research",
                duration_minutes: 90,
                difficulty: "Intermediate",
                resources: [],
                completion_criteria: "Written architecture spec in repo README.",
              },
              {
                task_index: 2,
                title: "Build Core Pipeline / Application",
                description: "Implement core modules with clean error handling and tests.",
                task_type: "Build",
                duration_minutes: 240,
                difficulty: "Intermediate",
                resources: [],
                completion_criteria: "Working prototype committed to GitHub.",
              },
            ],
          },
          {
            week_number: 4,
            theme: "Testing, Deployment & Proof",
            objectives: ["Deploy or containerize project and add proof to Career Proof Lab"],
            skills: ["Docker", "Testing"],
            checkpoint: "Project live or reproducible with automated tests.",
            estimated_hours: weeklyHours,
            tasks: [
              {
                task_index: 1,
                title: "Add unit/integration tests & CI checks",
                description: "Verify reliability and document benchmarks.",
                task_type: "Build",
                duration_minutes: 150,
                difficulty: "Intermediate",
                resources: [],
                completion_criteria: "Test suite passes with >= 80% core coverage.",
              },
              {
                task_index: 2,
                title: "Publish to Career Proof Lab",
                description: "Add project URL, tech stack, and learnings.",
                task_type: "Apply",
                duration_minutes: 45,
                difficulty: "Beginner",
                resources: [],
                completion_criteria: "Project visible in Proof Lab portfolio.",
              },
            ],
          },
        ],
      },
      {
        phase_index: 3,
        title: "Phase 3: Interview & Opportunity Readiness",
        description: "Sharpen problem-solving speed, system thinking, and targeted applications.",
        objectives: ["Complete mock interviews", "Apply to top-matched roles in Opportunity Hub"],
        target_skills: ["Interview Prep", "System Design"],
        milestone_title: "Application & Interview Ready",
        milestone_description: "85%+ readiness score and 5 tailored applications submitted.",
        weeks: [
          {
            week_number: 5,
            theme: "Technical Interview & Mock Practice",
            objectives: ["Practice timed problem solving and behavioral storytelling"],
            skills: ["Interview Prep"],
            checkpoint: "Complete 1 mentor mock session or full timed assessment.",
            estimated_hours: weeklyHours,
            tasks: [
              {
                task_index: 1,
                title: `Timed ${careerTitle} Mock Assessment`,
                description: "Simulate interview conditions across conceptual & coding prompts.",
                task_type: "Assess",
                duration_minutes: 60,
                difficulty: "Advanced",
                resources: [],
                completion_criteria: "Score >= 75% overall.",
              },
              {
                task_index: 2,
                title: "Tailor Resume & Apply to Top 5 Matched Roles",
                description: "Use Job Description Analyzer to align keywords and apply.",
                task_type: "Apply",
                duration_minutes: 120,
                difficulty: "Intermediate",
                resources: [],
                completion_criteria: "5 tailored applications submitted.",
              },
            ],
          },
        ],
      },
    ],
  }

  return {
    data: roadmap,
    source: "demo",
    notice: "Demo Fallback: Generated locally from your profile, skill gaps, and JD insights. Connect Gemini backend for richer custom roadmaps.",
  }
}

// ---------- 7. ADAPTIVE ROADMAP PROPOSAL ----------
export async function proposeRoadmapAdaptation(
  trigger: string,
  context: Record<string, unknown>,
  roadmapSummary: { title: string; career_title: string; readiness_estimate: number; week_count: number }
): Promise<AIResult<RoadmapAdaptationProposal>> {
  const live = await invokeBackendAI(
    "adapt_roadmap",
    { trigger, context, roadmapSummary },
    RoadmapAdaptationProposalSchema
  )
  if (live) {
    return { data: live.data, source: "ai" }
  }

  const missingSkills = (context.missing_skills as string[] | undefined) ?? ["System Design"]
  const primarySkill = missingSkills[0] ?? "Target Skill"
  const newReadiness = Math.min(95, Math.max(30, roadmapSummary.readiness_estimate + (trigger === "assessment" ? 6 : 2)))

  return {
    data: {
      summary: `Adapted "${roadmapSummary.title}" based on ${trigger}`,
      reason: `Detected new priority around ${primarySkill} from ${trigger}. Your completed task progress is 100% preserved.`,
      new_readiness_estimate: newReadiness,
      proposed_changes: [
        {
          id: `adapt-${Date.now()}-1`,
          change_type: "add_week_tasks",
          target_week: Math.min(2, roadmapSummary.week_count),
          title: `Add focused ${primarySkill} remediation task`,
          description: `Inserts a 90-minute hands-on task in Week ${Math.min(2, roadmapSummary.week_count)} targeting ${primarySkill} without altering completed tasks.`,
          task: {
            task_index: 99,
            title: `Adaptive Focus: ${primarySkill} Practical Drill`,
            description: `Targeted exercise added from ${trigger} to close your ${primarySkill} gap.`,
            task_type: "Build",
            duration_minutes: 90,
            difficulty: "Intermediate",
            resources: [{ title: "Curated Practice Checklist (Unverified)", url: null, verified: false }],
            completion_criteria: `Complete a working ${primarySkill} example and attach evidence.`,
          },
        },
        {
          id: `adapt-${Date.now()}-2`,
          change_type: "update_readiness",
          title: `Recalibrate readiness estimate to ${newReadiness}%`,
          description: "Updates your roadmap readiness baseline based on latest verified evidence.",
        },
      ],
    },
    source: "demo",
    notice: "Demo Fallback: Adaptation proposal generated locally. Review and accept below to apply.",
  }
}

// ---------- 7. AI MENTOR MATCHING ----------
export interface MentorMatchingInput {
  id: string
  name: string
  headline: string
  domain: string
  mentor_type: string
  career_paths: string[]
  expertise: string[]
  technologies: string[]
  mentoring_topics: string[]
  availability_days: number[]
  has_availability: boolean
  is_paid: boolean
}

export interface StudentMatchingContext {
  targetCareer: string | null
  skillGaps: string[]
  roadmapPhaseTitle: string | null
  roadmapPhaseSkills: string[]
  interests: string[]
  weeklyHours?: number | null
}

export async function generateMentorMatches(
  student: StudentContextProfile,
  matchingContext: StudentMatchingContext,
  mentors: MentorMatchingInput[]
): Promise<AIResult<MentorMatchRecommendation[]>> {
  const live = await invokeBackendAI(
    "mentor_matching",
    {
      studentContext: student,
      targetCareer: matchingContext.targetCareer,
      skillGaps: matchingContext.skillGaps,
      roadmapPhase: matchingContext.roadmapPhaseTitle
        ? { title: matchingContext.roadmapPhaseTitle, skills: matchingContext.roadmapPhaseSkills }
        : null,
      interests: matchingContext.interests,
      mentors,
    },
    MentorMatchingResponseSchema
  )

  if (live) {
    return { data: live.data.recommendations, source: "ai" }
  }

  // Deterministic transparent heuristic fallback
  const targetLower = (matchingContext.targetCareer ?? "").toLowerCase()
  const gapTokens = matchingContext.skillGaps.map((g) => g.toLowerCase())
  const phaseTokens = matchingContext.roadmapPhaseSkills.map((s) => s.toLowerCase())
  const interestTokens = matchingContext.interests.map((i) => i.toLowerCase())

  const recommendations: MentorMatchRecommendation[] = mentors.map((m) => {
    let score = 45 // Base relevance
    const factors: MentorMatchRecommendation["matched_factors"] = []

    const mentorSkills = [...m.expertise, ...m.technologies].map((s) => s.toLowerCase())
    const mentorPaths = m.career_paths.map((p) => p.toLowerCase())
    const mentorTopics = m.mentoring_topics.map((t) => t.toLowerCase())

    // 1. Target career match
    const careerHit =
      targetLower &&
      (mentorPaths.some((p) => p.includes(targetLower) || targetLower.includes(p)) ||
        m.headline.toLowerCase().includes(targetLower) ||
        m.domain.toLowerCase().includes(targetLower))
    if (careerHit && matchingContext.targetCareer) {
      score += 22
      factors.push({
        dimension: "target_career",
        label: "Target Career",
        detail: `Directly supports ${matchingContext.targetCareer}`,
      })
    }

    // 2. Skill gap coverage
    const coveredGaps = matchingContext.skillGaps.filter((gap) => {
      const g = gap.toLowerCase()
      return mentorSkills.some((ms) => ms.includes(g) || g.includes(ms))
    })
    if (coveredGaps.length > 0) {
      score += Math.min(20, coveredGaps.length * 7)
      factors.push({
        dimension: "skill_gaps",
        label: "Skill Gaps",
        detail: `Covers ${coveredGaps.slice(0, 3).join(", ")}`,
      })
    }

    // 3. Roadmap phase alignment
    const phaseHits = matchingContext.roadmapPhaseSkills.filter((ps) => {
      const p = ps.toLowerCase()
      return mentorSkills.some((ms) => ms.includes(p) || p.includes(ms))
    })
    if (phaseHits.length > 0 && matchingContext.roadmapPhaseTitle) {
      score += Math.min(12, phaseHits.length * 4)
      factors.push({
        dimension: "roadmap_phase",
        label: "Roadmap Phase",
        detail: `Aligns with "${matchingContext.roadmapPhaseTitle}" (${phaseHits.slice(0, 2).join(", ")})`,
      })
    }

    // 4. Interests & domain overlap
    const interestHits = interestTokens.filter(
      (it) =>
        m.domain.toLowerCase().includes(it) ||
        mentorSkills.some((ms) => ms.includes(it)) ||
        mentorPaths.some((mp) => mp.includes(it))
    )
    if (interestHits.length > 0) {
      score += 8
      factors.push({
        dimension: "interests",
        label: "Interests",
        detail: `Matches your interest in ${interestHits.slice(0, 2).join(", ")}`,
      })
    }

    // 5. Topics & availability
    const hasGuidanceTopic = mentorTopics.some(
      (t) => t.includes("career") || t.includes("interview") || t.includes("project") || t.includes("roadmap")
    )
    if (hasGuidanceTopic) {
      score += 4
      factors.push({
        dimension: "topics",
        label: "Topics",
        detail: `Offers ${m.mentoring_topics.slice(0, 2).join(" & ")}`,
      })
    }

    if (m.has_availability) {
      score += 5
      factors.push({
        dimension: "availability",
        label: "Availability",
        detail: `${m.availability_days.length} weekly slot${m.availability_days.length === 1 ? "" : "s"} open`,
      })
    }

    const clamped = Math.min(98, Math.max(40, Math.round(score)))
    const topReasons = factors.slice(0, 3).map((f) => f.detail).join("; ")
    const explanation =
      factors.length > 0
        ? `Matched at ${clamped}% because: ${topReasons}.`
        : `General career mentor in ${m.domain} with ${m.mentoring_topics.slice(0, 2).join(" and ")}.`

    const suggested_session_type =
      coveredGaps.length > 0
        ? "Project Review"
        : matchingContext.roadmapPhaseTitle
        ? "Roadmap Check-in"
        : "1:1 Career Guidance"

    const suggested_focus =
      coveredGaps.length > 0
        ? `Closing your ${coveredGaps[0]} gap for ${matchingContext.targetCareer ?? m.domain}`
        : `Planning next steps in ${matchingContext.roadmapPhaseTitle ?? m.domain}`

    return {
      mentor_id: m.id,
      match_score: clamped,
      explanation,
      matched_factors: factors,
      suggested_session_type,
      suggested_focus,
    }
  })

  recommendations.sort((a, b) => b.match_score - a.match_score)

  return {
    data: recommendations,
    source: "demo",
    notice: "Matched transparently using your target career, skill gaps, roadmap phase, interests, and mentor availability.",
  }
}

