import type { MatchReason, OppMatch, OpportunityLite, ProjectLite, SkillEvidence } from './types/ecosystem';
import { norm, skillMatches } from './mentorMatching';
import { strongestEvidence } from './evidence';

export function matchOpportunity(
  opp: OpportunityLite,
  evidence: SkillEvidence[],
  ctx: { targetCareer?: string | null; projects: ProjectLite[]; studentLevel?: 'entry' | 'junior' | 'mid' | 'senior' },
): OppMatch {
  const matched: OppMatch['matched'] = [], missing: string[] = [], partial: string[] = [];
  let reqScore = 0;
  for (const s of opp.skills_required) {
    const e = strongestEvidence(evidence, s);
    if (e) { matched.push({ skill: s, via: e.type }); reqScore += e.effective / 100; if (e.effective < 50) partial.push(s); }
    else missing.push(s);
  }
  const reqPts = opp.skills_required.length ? Math.round(65 * reqScore / opp.skills_required.length) : 0;

  let prefPts = 0;
  if (opp.skills_preferred.length) {
    const hit = opp.skills_preferred.filter(s => strongestEvidence(evidence, s)).length;
    prefPts = Math.round(15 * hit / opp.skills_preferred.length);
  }
  const careerHit = !!(ctx.targetCareer && opp.domain && (skillMatches(ctx.targetCareer, opp.domain) || norm(opp.title).includes(norm(ctx.targetCareer))));
  const careerPts = careerHit ? 10 : 0;

  const order = ['entry', 'junior', 'mid', 'senior'] as const;
  const gap = opp.experience_level && ctx.studentLevel ? order.indexOf(opp.experience_level) - order.indexOf(ctx.studentLevel) : 0;
  const expPts = gap <= 0 ? 5 : gap === 1 ? 2 : 0;

  const relevantProjects = ctx.projects.filter((p: ProjectLite) => p.evaluated &&
    p.skills.some((ps: string) => [...opp.skills_required, ...opp.skills_preferred].some((os: string) => skillMatches(ps, os))));

  const breakdown: MatchReason[] = [
    { label: 'Required skills', points: reqPts, max: 65, detail: `${matched.length}/${opp.skills_required.length} have evidence; self-reported counts at half weight` },
    { label: 'Preferred skills', points: prefPts, max: 15, detail: `${opp.skills_preferred.length ? 'matched against your evidence' : 'none listed'}` },
    { label: 'Target career', points: careerPts, max: 10, detail: careerHit ? 'Aligned with your target career' : 'Not clearly aligned with your target career' },
    { label: 'Experience level', points: expPts, max: 5, detail: opp.experience_level ? `Role is ${opp.experience_level}-level` : 'Level not stated' },
  ];

  const recommendations: string[] = [];
  if (missing.length) recommendations.push(`Add roadmap tasks for: ${missing.slice(0, 4).join(', ')}`);
  if (partial.length) recommendations.push(`Strengthen with a Proof Lab challenge: ${partial.slice(0, 3).join(', ')}`);
  const selfOnly = matched.filter((m: { skill: string; via: string }) => m.via === 'self_reported').map((m: { skill: string; via: string }) => m.skill);
  if (selfOnly.length) recommendations.push(`Verify via assessment or project (currently self-reported): ${selfOnly.slice(0, 4).join(', ')}`);
  if (!relevantProjects.length) recommendations.push('No evaluated project covers this role yet — complete a related challenge before applying');

  return { score: Math.min(100, breakdown.reduce((s, r) => s + r.points, 0)), matched, missing, relevantProjects, breakdown, recommendations };
}

