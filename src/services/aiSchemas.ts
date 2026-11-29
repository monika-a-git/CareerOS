import { z } from "zod"

export const DataSourceSchema = z.enum(["ai", "demo"])
export type DataSource = z.infer<typeof DataSourceSchema>

// 1. Career Discovery
export const CareerRecommendationItemSchema = z.object({
  career_title: z.string(),
  description: z.string(),
  compatibility_score: z.number().min(0).max(100),
  explanation: z.string(),
  required_skills: z.array(z.string()),
  existing_skills: z.array(z.string()),
  missing_skills: z.array(z.string()),
  responsibilities: z.array(z.string()),
  growth_opportunities: z.string(),
  entry_level_roles: z.array(z.string()),
})

export const CareerDiscoveryResponseSchema = z.object({
  recommendations: z.array(CareerRecommendationItemSchema).min(1),
})

export type CareerRecommendationItem = z.infer<typeof CareerRecommendationItemSchema>

// 2. Adaptive Skill Assessment
export const AssessmentQuestionItemSchema = z.object({
  question_index: z.number(),
  question_type: z.enum(["mcq", "conceptual", "scenario", "coding"]),
  skill_tag: z.string(),
  difficulty: z.enum(["easy", "medium", "hard"]),
  prompt: z.string(),
  options: z.array(z.string()),
  correct_answer: z.string(),
  explanation: z.string(),
})

export const AssessmentGenerationResponseSchema = z.object({
  career_title: z.string(),
  duration_minutes: z.number().min(5).max(60),
  questions: z.array(AssessmentQuestionItemSchema).min(3),
})

export type AssessmentQuestionItem = z.infer<typeof AssessmentQuestionItemSchema>

export const AssessmentEvaluationResponseSchema = z.object({
  overall_score: z.number().min(0).max(100),
  skill_scores: z.record(z.string(), z.number().min(0).max(100)),
  strengths: z.array(z.string()),
  weaknesses: z.array(z.string()),
  summary: z.string(),
  question_feedback: z.array(
    z.object({
      question_index: z.number(),
      is_correct: z.boolean(),
      score: z.number().min(0).max(100),
      feedback: z.string(),
    })
  ),
})

export type AssessmentEvaluationResponse = z.infer<typeof AssessmentEvaluationResponseSchema>

// 3. Skill-Gap Analysis
export const SkillGapItemSchema = z.object({
  skill_name: z.string(),
  current_level: z.number().min(0).max(100),
  required_level: z.number().min(0).max(100),
  gap_score: z.number().min(0).max(100),
  priority: z.enum(["critical", "high", "medium", "low"]),
  source: z.enum(["self_reported", "assessment_verified", "project_evidenced"]),
  learning_action: z.string(),
})

export const SkillGapResponseSchema = z.object({
  career_title: z.string(),
  gaps: z.array(SkillGapItemSchema),
})

export type SkillGapItem = z.infer<typeof SkillGapItemSchema>

// 4. Job Description Analyzer
export const JobDescriptionAnalysisSchema = z.object({
  company: z.string().nullable().optional(),
  job_title: z.string().nullable().optional(),
  required_skills: z.array(z.string()),
  preferred_skills: z.array(z.string()),
  responsibilities: z.array(z.string()),
  qualifications: z.array(z.string()),
  match_estimate: z.number().min(0).max(100),
  matched_skills: z.array(z.string()),
  missing_skills: z.array(z.string()),
  priorities: z.array(
    z.object({
      skill: z.string(),
      priority: z.enum(["critical", "high", "medium", "low"]),
      reason: z.string(),
    })
  ),
  recommended_actions: z.array(z.string()),
  roadmap_modifications: z.array(
    z.object({
      action: z.enum(["add_task", "prioritize_skill", "adjust_phase"]),
      title: z.string(),
      reason: z.string(),
      skill: z.string(),
      task_type: z.enum(["Learn", "Practice", "Build", "Assess", "Research", "Apply"]).optional(),
      duration_minutes: z.number().optional(),
    })
  ),
})

export type JobDescriptionAnalysisResult = z.infer<typeof JobDescriptionAnalysisSchema>

// 5. AI Career Roadmap
export const RoadmapResourceSchema = z.object({
  title: z.string(),
  url: z.string().nullable().optional(),
  verified: z.boolean().default(false),
  note: z.string().optional(),
})

export const RoadmapTaskItemSchema = z.object({
  task_index: z.number(),
  title: z.string(),
  description: z.string(),
  task_type: z.enum(["Learn", "Practice", "Build", "Assess", "Research", "Apply"]),
  duration_minutes: z.number().min(15).max(600),
  difficulty: z.enum(["Beginner", "Intermediate", "Advanced"]),
  resources: z.array(RoadmapResourceSchema),
  completion_criteria: z.string(),
})

export const RoadmapWeekItemSchema = z.object({
  week_number: z.number().min(1),
  theme: z.string(),
  objectives: z.array(z.string()),
  skills: z.array(z.string()),
  checkpoint: z.string(),
  estimated_hours: z.number().min(1).max(60),
  tasks: z.array(RoadmapTaskItemSchema).min(1),
})

export const RoadmapPhaseItemSchema = z.object({
  phase_index: z.number().min(1),
  title: z.string(),
  description: z.string(),
  objectives: z.array(z.string()),
  target_skills: z.array(z.string()),
  milestone_title: z.string(),
  milestone_description: z.string(),
  weeks: z.array(RoadmapWeekItemSchema).min(1),
})

export const RoadmapGenerationResponseSchema = z.object({
  career_title: z.string(),
  title: z.string(),
  duration_weeks: z.number().min(4).max(52),
  starting_level: z.string(),
  readiness_estimate: z.number().min(0).max(100),
  target_skills: z.array(z.string()),
  objectives: z.array(z.string()),
  phases: z.array(RoadmapPhaseItemSchema).min(1),
})

export type RoadmapGenerationResponse = z.infer<typeof RoadmapGenerationResponseSchema>

// 6. Adaptive Roadmap Proposal
export const RoadmapAdaptationProposalSchema = z.object({
  summary: z.string(),
  reason: z.string(),
  proposed_changes: z.array(
    z.object({
      id: z.string(),
      change_type: z.enum(["add_week_tasks", "reprioritize_skill", "update_readiness", "add_project"]),
      target_week: z.number().optional(),
      title: z.string(),
      description: z.string(),
      task: RoadmapTaskItemSchema.optional(),
    })
  ),
  new_readiness_estimate: z.number().min(0).max(100).optional(),
})

export type RoadmapAdaptationProposal = z.infer<typeof RoadmapAdaptationProposalSchema>

// 7. AI Mentor Matching
export const MentorMatchRecommendationSchema = z.object({
  mentor_id: z.string(),
  match_score: z.number().min(0).max(100),
  explanation: z.string(),
  matched_factors: z.array(
    z.object({
      dimension: z.enum([
        "target_career",
        "skill_gaps",
        "roadmap_phase",
        "interests",
        "topics",
        "availability",
      ]),
      label: z.string(),
      detail: z.string(),
    })
  ),
  suggested_session_type: z.string(),
  suggested_focus: z.string(),
})

export const MentorMatchingResponseSchema = z.object({
  recommendations: z.array(MentorMatchRecommendationSchema).min(1),
})

export type MentorMatchRecommendation = z.infer<typeof MentorMatchRecommendationSchema>

// 8. Career Proof Lab Evaluation
export const ProofEvaluationResponseSchema = z.object({
  overall_score: z.number().min(0).max(100),
  passed: z.boolean(),
  summary: z.string(),
  strengths: z.array(z.string()),
  improvements: z.array(z.string()),
  verified_skills: z.array(
    z.object({
      skill: z.string(),
      level: z.number().min(0).max(100),
    })
  ),
  inspected_chars: z.number().min(0),
})

export type ProofEvaluationResponse = z.infer<typeof ProofEvaluationResponseSchema>



