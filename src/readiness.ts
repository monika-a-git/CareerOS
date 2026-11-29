import type { SkillEvidence } from './types/ecosystem';
import { strongestEvidence } from './evidence';

/** Readiness = evidence-weighted coverage of the target role's required skills. null when nothing to measure. */
export function readinessEstimate(requiredSkills: { skill: string; requiredLevel: number }[], evidence: SkillEvidence[]): number | null {
  if (!requiredSkills.length) return null;
  const total = requiredSkills.reduce((s, r) => s + Math.min(1, (strongestEvidence(evidence, r.skill)?.effective ?? 0) / Math.max(1, r.requiredLevel)), 0);
  return Math.round(100 * total / requiredSkills.length);
}
