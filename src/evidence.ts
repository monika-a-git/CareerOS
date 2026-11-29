import type { EvidenceType, SkillEvidence } from './types/ecosystem';
import { skillMatches } from './mentorMatching';

/** How much each evidence type counts toward "demonstrated". Self-reported is deliberately discounted. */
export const EVIDENCE_WEIGHT: Record<EvidenceType, number> = {
  project_evidenced: 1.0, assessment_verified: 0.85, self_reported: 0.5,
};

/** Evidence types are kept SEPARATE; this only picks the strongest one for display/ranking. */
export function strongestEvidence(all: SkillEvidence[], skill: string) {
  const rows = all.filter(e => skillMatches(e.skill, skill));
  if (!rows.length) return null;
  const best = rows.reduce((a, b) => EVIDENCE_WEIGHT[b.evidence_type] * b.level > EVIDENCE_WEIGHT[a.evidence_type] * a.level ? b : a);
  return { type: best.evidence_type, level: best.level, effective: Math.round(EVIDENCE_WEIGHT[best.evidence_type] * best.level) };
}

export function groupByType(all: SkillEvidence[]): Record<EvidenceType, SkillEvidence[]> {
  const g: Record<EvidenceType, SkillEvidence[]> = { self_reported: [], assessment_verified: [], project_evidenced: [] };
  for (const e of all) g[e.evidence_type].push(e);
  return g;
}

export interface EvaluationForEvidence {
  source: 'ai' | 'demo' | 'mentor';
  overallScore: number;
  /** characters of student-provided text/code/file content that was ACTUALLY read by the evaluator */
  inspectedChars: number;
  challengeSkills: string[];
}

/**
 * The ONLY place that decides whether an evaluation yields project_evidenced skills.
 * Completing / opening / submitting a challenge never calls this — only a real evaluation does.
 * (Mirrored in supabase/functions/careeros-proof-ai; the DB additionally requires evaluation_id.)
 */
export function evidenceFromEvaluation(ev: EvaluationForEvidence): { skill: string; level: number }[] {
  if (ev.source === 'demo') return [];             // demo output is never evidence
  if (ev.inspectedChars < 200) return [];          // URL-only / empty submissions prove nothing
  if (ev.overallScore < 50) return [];
  const level = Math.max(30, Math.min(95, Math.round(ev.overallScore)));
  return ev.challengeSkills.map(skill => ({ skill, level }));
}

