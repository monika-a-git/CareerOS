export type EvidenceType = "project_evidenced" | "assessment_verified" | "self_reported"

export interface SkillEvidence {
  skill: string
  evidence_type: EvidenceType
  level: number
  evaluation_id?: string | null
}

export interface MatchReason {
  label: string
  points: number
  max: number
  detail: string
}

export interface ProjectLite {
  id?: string
  title?: string
  evaluated: boolean
  skills: string[]
}

export interface OpportunityLite {
  id?: string
  title: string
  domain?: string | null
  skills_required: string[]
  skills_preferred: string[]
  experience_level?: "entry" | "junior" | "mid" | "senior" | null
}

export interface OppMatch {
  score: number
  matched: { skill: string; via: EvidenceType }[]
  missing: string[]
  relevantProjects: ProjectLite[]
  breakdown: MatchReason[]
  recommendations: string[]
}
