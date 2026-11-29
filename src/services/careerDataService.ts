import { supabase, DEMO_MODE } from "@/lib/supabase"
import type {
  AssessmentEvaluationResponse,
  AssessmentQuestionItem,
  CareerRecommendationItem,
  DataSource,
  JobDescriptionAnalysisResult,
  RoadmapAdaptationProposal,
  RoadmapGenerationResponse,
  SkillGapItem,
} from "./aiSchemas"
import type { StudentContextProfile } from "./aiService"

// ---------- Persisted Domain Models ----------
export interface StoredCareerRecommendation extends CareerRecommendationItem {
  id: string
  is_target: boolean
  is_demo: boolean
  created_at: string
}

export interface StoredAssessment {
  id: string
  career_title: string
  status: "in_progress" | "completed"
  duration_minutes: number
  total_questions: number
  started_at: string
  completed_at: string | null
  questions: (AssessmentQuestionItem & { id: string })[]
  result?: AssessmentEvaluationResponse & { id: string; is_demo: boolean; created_at: string }
}

export interface StoredSkillGap extends SkillGapItem {
  id: string
  career_title: string
  is_demo: boolean
  updated_at: string
}

export interface StoredJDAnalysis extends JobDescriptionAnalysisResult {
  id: string
  source_url: string | null
  raw_text: string
  is_demo: boolean
  created_at: string
}

export interface StoredRoadmapTask {
  id: string
  week_id: string
  task_index: number
  title: string
  description: string
  task_type: "Learn" | "Practice" | "Build" | "Assess" | "Research" | "Apply"
  duration_minutes: number
  difficulty: "Beginner" | "Intermediate" | "Advanced"
  resources: { title: string; url?: string | null; verified?: boolean; note?: string }[]
  completion_criteria: string
  due_date: string | null
  status: "pending" | "in_progress" | "completed" | "skipped"
  evidence_url?: string | null
  evidence_note?: string | null
  completed_at?: string | null
}

export interface StoredRoadmapWeek {
  id: string
  phase_id: string
  week_number: number
  theme: string
  objectives: string[]
  skills: string[]
  checkpoint: string
  estimated_hours: number
  tasks: StoredRoadmapTask[]
}

export interface StoredRoadmapPhase {
  id: string
  phase_index: number
  title: string
  description: string
  objectives: string[]
  target_skills: string[]
  milestone_summary: string
  weeks: StoredRoadmapWeek[]
}

export interface StoredMilestone {
  id: string
  phase_id: string | null
  title: string
  description: string
  target_week: number
  is_achieved: boolean
  achieved_at: string | null
}

export interface StoredRoadmapNote {
  id: string
  roadmap_id: string
  week_id: string | null
  task_id: string | null
  content: string
  created_at: string
}

export interface StoredRoadmap {
  id: string
  career_title: string
  title: string
  duration_weeks: number
  starting_level: string
  readiness_estimate: number
  target_skills: string[]
  objectives: string[]
  status: "active" | "archived"
  adaptation_history: { timestamp: string; summary: string; reason: string }[]
  is_demo: boolean
  created_at: string
  phases: StoredRoadmapPhase[]
  milestones: StoredMilestone[]
  notes: StoredRoadmapNote[]
}

// ---------- LocalStorage Demo Store ----------
function demoKey(userId: string, bucket: string) {
  return `careeros_${bucket}_${userId}`
}

function readLocal<T>(userId: string, bucket: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(demoKey(userId, bucket))
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function writeLocal<T>(userId: string, bucket: string, value: T) {
  localStorage.setItem(demoKey(userId, bucket), JSON.stringify(value))
}

function uid(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}

// ---------- Profile Context Loader ----------
export async function loadStudentContext(userId: string, fullName: string): Promise<StudentContextProfile> {
  if (DEMO_MODE) {
    const saved = readLocal<Partial<StudentContextProfile>>(userId, "student_context", {})
    return {
      fullName: fullName || "Priya Sharma",
      college: saved.college ?? "IIT Bombay",
      degree: saved.degree ?? "B.Tech",
      branch: saved.branch ?? "Computer Science",
      academicYear: saved.academicYear ?? "3rd Year",
      weeklyHours: saved.weeklyHours ?? 10,
      learningStyle: saved.learningStyle ?? "Project-based",
      targetCareer: saved.targetCareer ?? "AI/ML Engineer",
      goals: saved.goals ?? "Become an ML Engineer at a product company",
      domains: saved.domains ?? ["Data Science & AI/ML", "Software Engineering"],
      skills: saved.skills ?? [
        { name: "Python", level: 4, source: "self_reported" },
        { name: "SQL", level: 3, source: "self_reported" },
        { name: "Pandas", level: 3, source: "project_evidenced" },
        { name: "Git", level: 3, source: "self_reported" },
      ],
      projects: saved.projects ?? [
        { title: "Sentiment Analysis API", tech_stack: ["Python", "FastAPI", "Docker"] },
      ],
    }
  }

  const [{ data: sp }, { data: ci }, { data: ps }, { data: proj }] = await Promise.all([
    supabase.from("student_profiles").select("*").eq("profile_id", userId).maybeSingle(),
    supabase.from("career_interests").select("*").eq("profile_id", userId).maybeSingle(),
    supabase.from("profile_skills").select("*").eq("profile_id", userId),
    supabase.from("projects").select("title, tech_stack").eq("profile_id", userId),
  ])

  return {
    fullName,
    college: sp?.college,
    degree: sp?.degree,
    branch: sp?.branch,
    academicYear: sp?.academic_year,
    weeklyHours: sp?.weekly_hours ?? 10,
    learningStyle: sp?.learning_style,
    targetCareer: sp?.target_career ?? ci?.target_roles?.[0] ?? null,
    goals: ci?.goals ?? "",
    domains: ci?.domain ? ci.domain.split(",").map((s) => s.trim()).filter(Boolean) : [],
    skills: (ps ?? []).map((s) => ({
      name: s.skill_name,
      level: s.verified_score ?? s.level,
      source: s.source,
    })),
    projects: (proj ?? []).map((p) => ({ title: p.title, tech_stack: p.tech_stack ?? [] })),
  }
}

// ---------- Career Discovery ----------
export async function getCareerRecommendations(userId: string): Promise<StoredCareerRecommendation[]> {
  if (DEMO_MODE) {
    return readLocal<StoredCareerRecommendation[]>(userId, "career_recs", [])
  }
  const { data } = await supabase
    .from("career_recommendations")
    .select("*")
    .eq("profile_id", userId)
    .order("compatibility_score", { ascending: false })
  return (data ?? []) as StoredCareerRecommendation[]
}

export async function saveCareerRecommendations(
  userId: string,
  items: CareerRecommendationItem[],
  source: DataSource,
  preserveTargetTitle?: string | null
): Promise<StoredCareerRecommendation[]> {
  const now = new Date().toISOString()
  if (DEMO_MODE) {
    const existing = readLocal<StoredCareerRecommendation[]>(userId, "career_recs", [])
    const currentTarget = preserveTargetTitle ?? existing.find((e) => e.is_target)?.career_title
    const stored: StoredCareerRecommendation[] = items.map((item, idx) => ({
      ...item,
      id: uid("rec"),
      is_target: currentTarget ? item.career_title === currentTarget : idx === 0,
      is_demo: source === "demo",
      created_at: now,
    }))
    writeLocal(userId, "career_recs", stored)
    return stored
  }

  await supabase.from("career_recommendations").delete().eq("profile_id", userId)
  const rows = items.map((item, idx) => ({
    profile_id: userId,
    ...item,
    is_target: preserveTargetTitle ? item.career_title === preserveTargetTitle : idx === 0,
    is_demo: source === "demo",
  }))
  const { data } = await supabase.from("career_recommendations").insert(rows).select()
  return (data ?? []) as StoredCareerRecommendation[]
}

export async function setTargetCareer(userId: string, careerTitle: string): Promise<void> {
  if (DEMO_MODE) {
    const recs = readLocal<StoredCareerRecommendation[]>(userId, "career_recs", [])
    writeLocal(
      userId,
      "career_recs",
      recs.map((r) => ({ ...r, is_target: r.career_title === careerTitle }))
    )
    const ctx = readLocal<Record<string, unknown>>(userId, "student_context", {})
    writeLocal(userId, "student_context", { ...ctx, targetCareer: careerTitle })
    return
  }

  await supabase.from("career_recommendations").update({ is_target: false }).eq("profile_id", userId)
  await supabase
    .from("career_recommendations")
    .update({ is_target: true })
    .eq("profile_id", userId)
    .eq("career_title", careerTitle)
  await supabase.from("student_profiles").update({ target_career: careerTitle }).eq("profile_id", userId)
}

// ---------- Adaptive Assessments ----------
export async function getAssessments(userId: string): Promise<StoredAssessment[]> {
  if (DEMO_MODE) {
    return readLocal<StoredAssessment[]>(userId, "assessments", [])
  }

  const { data: rows } = await supabase
    .from("career_assessments")
    .select("*")
    .eq("profile_id", userId)
    .order("created_at", { ascending: false })

  if (!rows?.length) return []

  const full: StoredAssessment[] = []
  for (const ca of rows) {
    const [{ data: qs }, { data: res }] = await Promise.all([
      supabase.from("assessment_questions").select("*").eq("assessment_id", ca.id).order("question_index"),
      supabase.from("assessment_results").select("*").eq("assessment_id", ca.id).maybeSingle(),
    ])
    full.push({
      id: ca.id,
      career_title: ca.career_title,
      status: ca.status,
      duration_minutes: ca.duration_minutes,
      total_questions: ca.total_questions,
      started_at: ca.started_at,
      completed_at: ca.completed_at,
      questions: (qs ?? []).map((q) => ({
        id: q.id,
        question_index: q.question_index,
        question_type: q.question_type,
        skill_tag: q.skill_tag,
        difficulty: q.difficulty,
        prompt: q.prompt,
        options: Array.isArray(q.options) ? (q.options as string[]) : [],
        correct_answer: q.correct_answer,
        explanation: q.explanation,
      })),
      result: res
        ? {
            id: res.id,
            overall_score: Number(res.overall_score),
            skill_scores: (res.skill_scores as Record<string, number>) ?? {},
            strengths: res.strengths ?? [],
            weaknesses: res.weaknesses ?? [],
            summary: res.summary ?? "",
            question_feedback: [],
            is_demo: res.is_demo,
            created_at: res.created_at,
          }
        : undefined,
    })
  }
  return full
}

export async function createAssessment(
  userId: string,
  careerTitle: string,
  durationMinutes: number,
  questions: AssessmentQuestionItem[]
): Promise<StoredAssessment> {
  const now = new Date().toISOString()
  if (DEMO_MODE) {
    const assessment: StoredAssessment = {
      id: uid("assess"),
      career_title: careerTitle,
      status: "in_progress",
      duration_minutes: durationMinutes,
      total_questions: questions.length,
      started_at: now,
      completed_at: null,
      questions: questions.map((q) => ({ ...q, id: uid("q") })),
    }
    const existing = readLocal<StoredAssessment[]>(userId, "assessments", [])
    writeLocal(userId, "assessments", [assessment, ...existing])
    return assessment
  }

  const { data: ca, error } = await supabase
    .from("career_assessments")
    .insert({
      profile_id: userId,
      career_title: careerTitle,
      status: "in_progress",
      duration_minutes: durationMinutes,
      total_questions: questions.length,
    })
    .select()
    .single()
  if (error || !ca) throw new Error(error?.message ?? "Failed to create assessment")

  const { data: insertedQs } = await supabase
    .from("assessment_questions")
    .insert(
      questions.map((q) => ({
        assessment_id: ca.id,
        question_index: q.question_index,
        question_type: q.question_type,
        skill_tag: q.skill_tag,
        difficulty: q.difficulty,
        prompt: q.prompt,
        options: q.options,
        correct_answer: q.correct_answer,
        explanation: q.explanation,
      }))
    )
    .select()
    .order("question_index")

  return {
    id: ca.id,
    career_title: ca.career_title,
    status: ca.status,
    duration_minutes: ca.duration_minutes,
    total_questions: ca.total_questions,
    started_at: ca.started_at,
    completed_at: ca.completed_at,
    questions: (insertedQs ?? []).map((q) => ({
      id: q.id,
      question_index: q.question_index,
      question_type: q.question_type,
      skill_tag: q.skill_tag,
      difficulty: q.difficulty,
      prompt: q.prompt,
      options: Array.isArray(q.options) ? (q.options as string[]) : [],
      correct_answer: q.correct_answer,
      explanation: q.explanation,
    })),
  }
}

export async function completeAssessment(
  userId: string,
  assessment: StoredAssessment,
  answers: Record<number, string>,
  evaluation: AssessmentEvaluationResponse,
  source: DataSource
): Promise<StoredAssessment> {
  const now = new Date().toISOString()

  if (DEMO_MODE) {
    const completed: StoredAssessment = {
      ...assessment,
      status: "completed",
      completed_at: now,
      result: {
        ...evaluation,
        id: uid("res"),
        is_demo: source === "demo",
        created_at: now,
      },
    }
    const existing = readLocal<StoredAssessment[]>(userId, "assessments", [])
    writeLocal(
      userId,
      "assessments",
      existing.map((a) => (a.id === assessment.id ? completed : a))
    )

    // Update verified skills in demo student_context
    const ctx = await loadStudentContext(userId, "")
    const updatedSkills = [...ctx.skills]
    for (const [skillName, score] of Object.entries(evaluation.skill_scores)) {
      const idx = updatedSkills.findIndex(
        (s) => s.name.toLowerCase() === skillName.toLowerCase() && s.source === "assessment_verified"
      )
      const level = Math.max(1, Math.min(5, Math.round(score / 20)))
      if (idx >= 0) updatedSkills[idx] = { name: skillName, level, source: "assessment_verified" }
      else updatedSkills.push({ name: skillName, level, source: "assessment_verified" })
    }
    writeLocal(userId, "student_context", { ...ctx, skills: updatedSkills })
    return completed
  }

  // Save answers
  const answerRows = assessment.questions.map((q) => {
    const fb = evaluation.question_feedback.find((f) => f.question_index === q.question_index)
    return {
      assessment_id: assessment.id,
      question_id: q.id,
      profile_id: userId,
      user_answer: answers[q.question_index] ?? "",
      is_correct: fb?.is_correct ?? false,
      score: fb?.score ?? 0,
      ai_feedback: fb?.feedback ?? "",
    }
  })
  await supabase.from("assessment_answers").upsert(answerRows, { onConflict: "assessment_id,question_id" })

  // Save result
  const { data: res } = await supabase
    .from("assessment_results")
    .upsert(
      {
        assessment_id: assessment.id,
        profile_id: userId,
        overall_score: evaluation.overall_score,
        skill_scores: evaluation.skill_scores,
        strengths: evaluation.strengths,
        weaknesses: evaluation.weaknesses,
        summary: evaluation.summary,
        is_demo: source === "demo",
      },
      { onConflict: "assessment_id" }
    )
    .select()
    .single()

  await supabase
    .from("career_assessments")
    .update({ status: "completed", completed_at: now })
    .eq("id", assessment.id)

  // Upsert assessment-verified skills in profile_skills
  for (const [skillName, score] of Object.entries(evaluation.skill_scores)) {
    await supabase.from("profile_skills").upsert(
      {
        profile_id: userId,
        skill_name: skillName,
        level: Math.max(1, Math.min(5, Math.round(score / 20))),
        source: "assessment_verified",
        verified_score: score,
      },
      { onConflict: "profile_id,skill_name,source" }
    )
  }

  return {
    ...assessment,
    status: "completed",
    completed_at: now,
    result: {
      ...evaluation,
      id: res?.id ?? uid("res"),
      is_demo: source === "demo",
      created_at: now,
    },
  }
}

// ---------- Skill Gaps ----------
export async function getSkillGaps(userId: string): Promise<StoredSkillGap[]> {
  if (DEMO_MODE) {
    return readLocal<StoredSkillGap[]>(userId, "skill_gaps", [])
  }
  const { data } = await supabase
    .from("skill_gap_analyses")
    .select("*")
    .eq("profile_id", userId)
    .order("gap_score", { ascending: false })
  return (data ?? []) as StoredSkillGap[]
}

export async function saveSkillGaps(
  userId: string,
  careerTitle: string,
  gaps: SkillGapItem[],
  source: DataSource
): Promise<StoredSkillGap[]> {
  const now = new Date().toISOString()
  if (DEMO_MODE) {
    const stored: StoredSkillGap[] = gaps.map((g) => ({
      ...g,
      id: uid("gap"),
      career_title: careerTitle,
      is_demo: source === "demo",
      updated_at: now,
    }))
    writeLocal(userId, "skill_gaps", stored)
    return stored
  }

  await supabase.from("skill_gap_analyses").delete().eq("profile_id", userId)
  const { data } = await supabase
    .from("skill_gap_analyses")
    .insert(
      gaps.map((g) => ({
        profile_id: userId,
        career_title: careerTitle,
        ...g,
        is_demo: source === "demo",
      }))
    )
    .select()
  return (data ?? []) as StoredSkillGap[]
}

// ---------- Job Description Analyses ----------
export async function getAnalyzedJDs(userId: string): Promise<StoredJDAnalysis[]> {
  if (DEMO_MODE) {
    return readLocal<StoredJDAnalysis[]>(userId, "analyzed_jds", [])
  }
  const { data } = await supabase
    .from("analyzed_job_descriptions")
    .select("*")
    .eq("profile_id", userId)
    .order("created_at", { ascending: false })
  return (data ?? []) as unknown as StoredJDAnalysis[]
}

export async function saveAnalyzedJD(
  userId: string,
  sourceUrl: string | null,
  rawText: string,
  analysis: JobDescriptionAnalysisResult,
  source: DataSource
): Promise<StoredJDAnalysis> {
  const now = new Date().toISOString()
  if (DEMO_MODE) {
    const item: StoredJDAnalysis = {
      ...analysis,
      id: uid("jd"),
      source_url: sourceUrl,
      raw_text: rawText,
      is_demo: source === "demo",
      created_at: now,
    }
    const existing = readLocal<StoredJDAnalysis[]>(userId, "analyzed_jds", [])
    writeLocal(userId, "analyzed_jds", [item, ...existing])
    return item
  }

  const { data } = await supabase
    .from("analyzed_job_descriptions")
    .insert({
      profile_id: userId,
      company: analysis.company,
      job_title: analysis.job_title,
      source_url: sourceUrl,
      raw_text: rawText,
      required_skills: analysis.required_skills,
      preferred_skills: analysis.preferred_skills,
      responsibilities: analysis.responsibilities,
      qualifications: analysis.qualifications,
      match_estimate: analysis.match_estimate,
      matched_skills: analysis.matched_skills,
      missing_skills: analysis.missing_skills,
      priorities: analysis.priorities,
      recommended_actions: analysis.recommended_actions,
      roadmap_modifications: analysis.roadmap_modifications,
      is_demo: source === "demo",
    })
    .select()
    .single()

  return data as unknown as StoredJDAnalysis
}

// ---------- Roadmaps ----------
export async function getActiveRoadmap(userId: string): Promise<StoredRoadmap | null> {
  if (DEMO_MODE) {
    return readLocal<StoredRoadmap | null>(userId, "active_roadmap", null)
  }

  const { data: rm } = await supabase
    .from("roadmaps")
    .select("*")
    .eq("profile_id", userId)
    .eq("status", "active")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle()

  if (!rm) return null

  const [{ data: phases }, { data: weeks }, { data: tasks }, { data: progress }, { data: milestones }, { data: notes }] =
    await Promise.all([
      supabase.from("roadmap_phases").select("*").eq("roadmap_id", rm.id).order("phase_index"),
      supabase.from("roadmap_weeks").select("*").eq("roadmap_id", rm.id).order("week_number"),
      supabase.from("roadmap_tasks").select("*").eq("roadmap_id", rm.id).order("task_index"),
      supabase.from("task_progress").select("*").eq("roadmap_id", rm.id).eq("profile_id", userId),
      supabase.from("roadmap_milestones").select("*").eq("roadmap_id", rm.id).order("target_week"),
      supabase.from("roadmap_notes").select("*").eq("roadmap_id", rm.id).eq("profile_id", userId).order("created_at", { ascending: false }),
    ])

  const progMap = new Map((progress ?? []).map((p) => [p.task_id, p]))
  const tasksByWeek = new Map<string, StoredRoadmapTask[]>()
  for (const t of tasks ?? []) {
    const p = progMap.get(t.id)
    const list = tasksByWeek.get(t.week_id) ?? []
    list.push({
      id: t.id,
      week_id: t.week_id,
      task_index: t.task_index,
      title: t.title,
      description: t.description,
      task_type: t.task_type,
      duration_minutes: t.duration_minutes,
      difficulty: t.difficulty,
      resources: Array.isArray(t.resources) ? (t.resources as StoredRoadmapTask["resources"]) : [],
      completion_criteria: t.completion_criteria,
      due_date: t.due_date,
      status: p?.status ?? "pending",
      evidence_url: p?.evidence_url,
      evidence_note: p?.evidence_note,
      completed_at: p?.completed_at,
    })
    tasksByWeek.set(t.week_id, list)
  }

  const weeksByPhase = new Map<string, StoredRoadmapWeek[]>()
  for (const w of weeks ?? []) {
    const list = weeksByPhase.get(w.phase_id) ?? []
    list.push({
      id: w.id,
      phase_id: w.phase_id,
      week_number: w.week_number,
      theme: w.theme,
      objectives: w.objectives ?? [],
      skills: w.skills ?? [],
      checkpoint: w.checkpoint,
      estimated_hours: Number(w.estimated_hours),
      tasks: tasksByWeek.get(w.id) ?? [],
    })
    weeksByPhase.set(w.phase_id, list)
  }

  return {
    id: rm.id,
    career_title: rm.career_title,
    title: rm.title,
    duration_weeks: rm.duration_weeks,
    starting_level: rm.starting_level,
    readiness_estimate: Number(rm.readiness_estimate),
    target_skills: rm.target_skills ?? [],
    objectives: rm.objectives ?? [],
    status: rm.status,
    adaptation_history: Array.isArray(rm.adaptation_history)
      ? (rm.adaptation_history as StoredRoadmap["adaptation_history"])
      : [],
    is_demo: rm.is_demo,
    created_at: rm.created_at,
    phases: (phases ?? []).map((p) => ({
      id: p.id,
      phase_index: p.phase_index,
      title: p.title,
      description: p.description,
      objectives: p.objectives ?? [],
      target_skills: p.target_skills ?? [],
      milestone_summary: p.milestone_summary,
      weeks: weeksByPhase.get(p.id) ?? [],
    })),
    milestones: (milestones ?? []).map((m) => ({
      id: m.id,
      phase_id: m.phase_id,
      title: m.title,
      description: m.description,
      target_week: m.target_week,
      is_achieved: m.is_achieved,
      achieved_at: m.achieved_at,
    })),
    notes: (notes ?? []).map((n) => ({
      id: n.id,
      roadmap_id: n.roadmap_id,
      week_id: n.week_id,
      task_id: n.task_id,
      content: n.content,
      created_at: n.created_at,
    })),
  }
}

export async function saveGeneratedRoadmap(
  userId: string,
  generated: RoadmapGenerationResponse,
  source: DataSource
): Promise<StoredRoadmap> {
  const now = new Date().toISOString()

  if (DEMO_MODE) {
    const roadmapId = uid("rm")
    const milestones: StoredMilestone[] = []
    const phases: StoredRoadmapPhase[] = generated.phases.map((p) => {
      const phaseId = uid("phase")
      const lastWeek = p.weeks[p.weeks.length - 1]?.week_number ?? p.phase_index * 2
      milestones.push({
        id: uid("ms"),
        phase_id: phaseId,
        title: p.milestone_title,
        description: p.milestone_description,
        target_week: lastWeek,
        is_achieved: false,
        achieved_at: null,
      })
      return {
        id: phaseId,
        phase_index: p.phase_index,
        title: p.title,
        description: p.description,
        objectives: p.objectives,
        target_skills: p.target_skills,
        milestone_summary: p.milestone_title,
        weeks: p.weeks.map((w) => {
          const weekId = uid("week")
          const due = new Date(Date.now() + w.week_number * 7 * 86400_000).toISOString().slice(0, 10)
          return {
            id: weekId,
            phase_id: phaseId,
            week_number: w.week_number,
            theme: w.theme,
            objectives: w.objectives,
            skills: w.skills,
            checkpoint: w.checkpoint,
            estimated_hours: w.estimated_hours,
            tasks: w.tasks.map((t) => ({
              id: uid("task"),
              week_id: weekId,
              task_index: t.task_index,
              title: t.title,
              description: t.description,
              task_type: t.task_type,
              duration_minutes: t.duration_minutes,
              difficulty: t.difficulty,
              resources: t.resources,
              completion_criteria: t.completion_criteria,
              due_date: due,
              status: "pending",
            })),
          }
        }),
      }
    })

    const stored: StoredRoadmap = {
      id: roadmapId,
      career_title: generated.career_title,
      title: generated.title,
      duration_weeks: generated.duration_weeks,
      starting_level: generated.starting_level,
      readiness_estimate: generated.readiness_estimate,
      target_skills: generated.target_skills,
      objectives: generated.objectives,
      status: "active",
      adaptation_history: [],
      is_demo: source === "demo",
      created_at: now,
      phases,
      milestones,
      notes: [],
    }
    writeLocal(userId, "active_roadmap", stored)
    return stored
  }

  // Archive previous active roadmaps
  await supabase.from("roadmaps").update({ status: "archived" }).eq("profile_id", userId).eq("status", "active")

  const { data: rm, error } = await supabase
    .from("roadmaps")
    .insert({
      profile_id: userId,
      career_title: generated.career_title,
      title: generated.title,
      duration_weeks: generated.duration_weeks,
      starting_level: generated.starting_level,
      readiness_estimate: generated.readiness_estimate,
      target_skills: generated.target_skills,
      objectives: generated.objectives,
      status: "active",
      is_demo: source === "demo",
    })
    .select()
    .single()
  if (error || !rm) throw new Error(error?.message ?? "Failed to save roadmap")

  for (const p of generated.phases) {
    const { data: phaseRow } = await supabase
      .from("roadmap_phases")
      .insert({
        roadmap_id: rm.id,
        phase_index: p.phase_index,
        title: p.title,
        description: p.description,
        objectives: p.objectives,
        target_skills: p.target_skills,
        milestone_summary: p.milestone_title,
      })
      .select()
      .single()
    if (!phaseRow) continue

    const lastWeek = p.weeks[p.weeks.length - 1]?.week_number ?? p.phase_index * 2
    await supabase.from("roadmap_milestones").insert({
      roadmap_id: rm.id,
      phase_id: phaseRow.id,
      title: p.milestone_title,
      description: p.milestone_description,
      target_week: lastWeek,
    })

    for (const w of p.weeks) {
      const { data: weekRow } = await supabase
        .from("roadmap_weeks")
        .insert({
          roadmap_id: rm.id,
          phase_id: phaseRow.id,
          week_number: w.week_number,
          theme: w.theme,
          objectives: w.objectives,
          skills: w.skills,
          checkpoint: w.checkpoint,
          estimated_hours: w.estimated_hours,
        })
        .select()
        .single()
      if (!weekRow) continue

      const due = new Date(Date.now() + w.week_number * 7 * 86400_000).toISOString().slice(0, 10)
      await supabase.from("roadmap_tasks").insert(
        w.tasks.map((t) => ({
          roadmap_id: rm.id,
          week_id: weekRow.id,
          task_index: t.task_index,
          title: t.title,
          description: t.description,
          task_type: t.task_type,
          duration_minutes: t.duration_minutes,
          difficulty: t.difficulty,
          resources: t.resources,
          completion_criteria: t.completion_criteria,
          due_date: due,
        }))
      )
    }
  }

  const loaded = await getActiveRoadmap(userId)
  if (!loaded) throw new Error("Failed to reload saved roadmap")
  return loaded
}

export async function updateTaskProgress(
  userId: string,
  roadmapId: string,
  taskId: string,
  status: "pending" | "in_progress" | "completed" | "skipped",
  evidenceUrl?: string,
  evidenceNote?: string
): Promise<void> {
  const completedAt = status === "completed" ? new Date().toISOString() : null

  if (DEMO_MODE) {
    const rm = readLocal<StoredRoadmap | null>(userId, "active_roadmap", null)
    if (!rm) return
    rm.phases = rm.phases.map((p) => ({
      ...p,
      weeks: p.weeks.map((w) => ({
        ...w,
        tasks: w.tasks.map((t) =>
          t.id === taskId
            ? {
                ...t,
                status,
                evidence_url: evidenceUrl ?? t.evidence_url,
                evidence_note: evidenceNote ?? t.evidence_note,
                completed_at: completedAt,
              }
            : t
        ),
      })),
    }))
    // Auto-update milestone achievement when all tasks in its phase are completed
    rm.milestones = rm.milestones.map((ms) => {
      const phase = rm.phases.find((p) => p.id === ms.phase_id)
      if (!phase) return ms
      const allTasks = phase.weeks.flatMap((w) => w.tasks)
      const done = allTasks.length > 0 && allTasks.every((t) => t.status === "completed")
      return { ...ms, is_achieved: done, achieved_at: done ? new Date().toISOString() : null }
    })
    writeLocal(userId, "active_roadmap", rm)
    return
  }

  await supabase.from("task_progress").upsert(
    {
      profile_id: userId,
      task_id: taskId,
      roadmap_id: roadmapId,
      status,
      ...(evidenceUrl !== undefined ? { evidence_url: evidenceUrl } : {}),
      ...(evidenceNote !== undefined ? { evidence_note: evidenceNote } : {}),
      completed_at: completedAt,
    },
    { onConflict: "profile_id,task_id" }
  )
}

export async function addRoadmapNote(
  userId: string,
  roadmapId: string,
  content: string,
  weekId?: string | null,
  taskId?: string | null
): Promise<StoredRoadmapNote> {
  const now = new Date().toISOString()
  if (DEMO_MODE) {
    const note: StoredRoadmapNote = {
      id: uid("note"),
      roadmap_id: roadmapId,
      week_id: weekId ?? null,
      task_id: taskId ?? null,
      content,
      created_at: now,
    }
    const rm = readLocal<StoredRoadmap | null>(userId, "active_roadmap", null)
    if (rm) {
      rm.notes = [note, ...rm.notes]
      writeLocal(userId, "active_roadmap", rm)
    }
    return note
  }

  const { data } = await supabase
    .from("roadmap_notes")
    .insert({
      profile_id: userId,
      roadmap_id: roadmapId,
      week_id: weekId ?? null,
      task_id: taskId ?? null,
      content,
    })
    .select()
    .single()
  return data as StoredRoadmapNote
}

export async function syncSkillsWithEvidence(
  userId: string,
  verified: { skill: string; level: number }[]
): Promise<void> {
  const profile = await loadStudentContext(userId, "Student")
  const existingMap = new Map(profile.skills.map((s) => [s.name.toLowerCase(), s]))

  for (const v of verified) {
    const existing = existingMap.get(v.skill.toLowerCase())
    if (existing) {
      existing.level = Math.max(existing.level, Math.round(v.level / 20))
      existing.source = "project_evidenced"
    } else {
      profile.skills.push({
        name: v.skill,
        level: Math.max(1, Math.min(5, Math.round(v.level / 20))),
        source: "project_evidenced",
      })
    }
  }

  // Persist updated context
  localStorage.setItem(`careeros_context_${userId}`, JSON.stringify(profile))
}

export async function applyRoadmapAdaptation(

  userId: string,
  roadmap: StoredRoadmap,
  proposal: RoadmapAdaptationProposal
): Promise<StoredRoadmap> {
  const historyEntry = {
    timestamp: new Date().toISOString(),
    summary: proposal.summary,
    reason: proposal.reason,
  }

  if (DEMO_MODE) {
    const updated: StoredRoadmap = {
      ...roadmap,
      readiness_estimate: proposal.new_readiness_estimate ?? roadmap.readiness_estimate,
      adaptation_history: [historyEntry, ...roadmap.adaptation_history],
      phases: roadmap.phases.map((p) => ({
        ...p,
        weeks: p.weeks.map((w) => {
          const matchingChanges = proposal.proposed_changes.filter(
            (c) => c.task && (c.target_week ?? 1) === w.week_number
          )
          if (!matchingChanges.length) return w
          const extraTasks: StoredRoadmapTask[] = matchingChanges.map((c, idx) => ({
            id: uid("task-adapt"),
            week_id: w.id,
            task_index: w.tasks.length + idx + 1,
            title: c.task!.title,
            description: c.task!.description,
            task_type: c.task!.task_type,
            duration_minutes: c.task!.duration_minutes,
            difficulty: c.task!.difficulty,
            resources: c.task!.resources,
            completion_criteria: c.task!.completion_criteria,
            due_date: new Date(Date.now() + w.week_number * 7 * 86400_000).toISOString().slice(0, 10),
            status: "pending",
          }))
          return { ...w, tasks: [...w.tasks, ...extraTasks] }
        }),
      })),
    }
    writeLocal(userId, "active_roadmap", updated)
    return updated
  }

  // Persist adaptation in Supabase while preserving all existing task_progress
  for (const change of proposal.proposed_changes) {
    if (change.task) {
      const targetWeekNum = change.target_week ?? 1
      const week = roadmap.phases.flatMap((p) => p.weeks).find((w) => w.week_number === targetWeekNum) ??
        roadmap.phases[0]?.weeks[0]
      if (week) {
        await supabase.from("roadmap_tasks").insert({
          roadmap_id: roadmap.id,
          week_id: week.id,
          task_index: week.tasks.length + 1,
          title: change.task.title,
          description: change.task.description,
          task_type: change.task.task_type,
          duration_minutes: change.task.duration_minutes,
          difficulty: change.task.difficulty,
          resources: change.task.resources,
          completion_criteria: change.task.completion_criteria,
        })
      }
    }
  }

  await supabase
    .from("roadmaps")
    .update({
      readiness_estimate: proposal.new_readiness_estimate ?? roadmap.readiness_estimate,
      adaptation_history: [historyEntry, ...roadmap.adaptation_history],
    })
    .eq("id", roadmap.id)

  return (await getActiveRoadmap(userId)) ?? roadmap
}

