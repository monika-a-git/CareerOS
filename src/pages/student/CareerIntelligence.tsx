import React, { useEffect, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { Sparkles, Compass, ShieldCheck, BarChart2, FileText, Loader2 } from "lucide-react"
import StudentShell from "@/components/layouts/StudentShell"
import { useAuth } from "@/contexts/AuthContext"
import { Badge } from "@/components/ui/badge"
import {
  analyzeJobDescription,
  evaluateAssessment,
  generateAdaptiveAssessment,
  generateCareerDiscovery,
  generateSkillGapAnalysis,
  proposeRoadmapAdaptation,
  type StudentContextProfile,
} from "@/services/aiService"
import {
  applyRoadmapAdaptation,
  completeAssessment,
  createAssessment,
  getActiveRoadmap,
  getAnalyzedJDs,
  getAssessments,
  getCareerRecommendations,
  getSkillGaps,
  loadStudentContext,
  saveAnalyzedJD,
  saveCareerRecommendations,
  saveSkillGaps,
  setTargetCareer,
  type StoredAssessment,
  type StoredCareerRecommendation,
  type StoredJDAnalysis,
  type StoredSkillGap,
} from "@/services/careerDataService"
import CareerDiscoveryTab from "@/components/career-intelligence/CareerDiscoveryTab"
import AdaptiveAssessmentTab from "@/components/career-intelligence/AdaptiveAssessmentTab"
import SkillGapTab from "@/components/career-intelligence/SkillGapTab"
import JobDescriptionTab from "@/components/career-intelligence/JobDescriptionTab"
import { cn } from "@/lib/utils"

type TabId = "discovery" | "assessment" | "gaps" | "jd"

export default function CareerIntelligence() {
  const { user, profile } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const initialTab = (searchParams.get("tab") as TabId) || "discovery"
  const [activeTab, setActiveTab] = useState<TabId>(initialTab)

  const [studentCtx, setStudentCtx] = useState<StudentContextProfile | null>(null)
  const [recommendations, setRecommendations] = useState<StoredCareerRecommendation[]>([])
  const [assessments, setAssessments] = useState<StoredAssessment[]>([])
  const [gaps, setGaps] = useState<StoredSkillGap[]>([])
  const [jdAnalyses, setJdAnalyses] = useState<StoredJDAnalysis[]>([])

  const [bootstrapping, setBootstrapping] = useState(true)
  const [loadingDiscovery, setLoadingDiscovery] = useState(false)
  const [generatingAssessment, setGeneratingAssessment] = useState(false)
  const [evaluatingAssessment, setEvaluatingAssessment] = useState(false)
  const [loadingGaps, setLoadingGaps] = useState(false)
  const [analyzingJD, setAnalyzingJD] = useState(false)
  const [notice, setNotice] = useState<string | undefined>(undefined)

  const userId = user?.id ?? "demo-student-001"
  const fullName = profile?.full_name ?? "Priya Sharma"

  const targetCareer =
    recommendations.find((r) => r.is_target)?.career_title ??
    studentCtx?.targetCareer ??
    recommendations[0]?.career_title ??
    "AI/ML Engineer"

  useEffect(() => {
    let mounted = true
    async function bootstrap() {
      setBootstrapping(true)
      try {
        const ctx = await loadStudentContext(userId, fullName)
        if (!mounted) return
        setStudentCtx(ctx)

        let [recs, assessList, gapList, jdList] = await Promise.all([
          getCareerRecommendations(userId),
          getAssessments(userId),
          getSkillGaps(userId),
          getAnalyzedJDs(userId),
        ])

        if (recs.length === 0) {
          const disc = await generateCareerDiscovery(ctx)
          recs = await saveCareerRecommendations(userId, disc.data, disc.source, ctx.targetCareer)
          if (mounted && disc.notice) setNotice(disc.notice)
        }

        const resolvedTarget =
          recs.find((r) => r.is_target)?.career_title ?? ctx.targetCareer ?? recs[0]?.career_title ?? "AI/ML Engineer"

        if (gapList.length === 0) {
          const latestScores = assessList.find((a) => a.status === "completed")?.result?.skill_scores
          const gapRes = await generateSkillGapAnalysis(resolvedTarget, ctx, latestScores)
          gapList = await saveSkillGaps(userId, resolvedTarget, gapRes.data, gapRes.source)
          if (mounted && gapRes.notice) setNotice((prev) => prev ?? gapRes.notice)
        }

        if (!mounted) return
        setRecommendations(recs)
        setAssessments(assessList)
        setGaps(gapList)
        setJdAnalyses(jdList)
      } finally {
        if (mounted) setBootstrapping(false)
      }
    }
    bootstrap()
    return () => {
      mounted = false
    }
  }, [userId, fullName])

  function switchTab(tab: TabId) {
    setActiveTab(tab)
    setSearchParams({ tab })
  }

  async function handleRefreshDiscovery() {
    if (!studentCtx) return
    setLoadingDiscovery(true)
    try {
      const res = await generateCareerDiscovery(studentCtx)
      const saved = await saveCareerRecommendations(userId, res.data, res.source, targetCareer)
      setRecommendations(saved)
      setNotice(res.notice)
    } finally {
      setLoadingDiscovery(false)
    }
  }

  async function handleSelectTarget(careerTitle: string) {
    await setTargetCareer(userId, careerTitle)
    setRecommendations((prev) => prev.map((r) => ({ ...r, is_target: r.career_title === careerTitle })))
    if (studentCtx) {
      setStudentCtx({ ...studentCtx, targetCareer: careerTitle })
      setLoadingGaps(true)
      const latestScores = assessments.find((a) => a.status === "completed" && a.career_title === careerTitle)?.result?.skill_scores
      const gapRes = await generateSkillGapAnalysis(careerTitle, studentCtx, latestScores)
      const savedGaps = await saveSkillGaps(userId, careerTitle, gapRes.data, gapRes.source)
      setGaps(savedGaps)
      setLoadingGaps(false)
    }
  }

  async function handleStartAssessment(careerTitle: string): Promise<StoredAssessment | null> {
    if (!studentCtx) return null
    setGeneratingAssessment(true)
    try {
      const res = await generateAdaptiveAssessment(careerTitle, studentCtx)
      setNotice(res.notice)
      const created = await createAssessment(userId, careerTitle, res.data.duration_minutes, res.data.questions)
      setAssessments((prev) => [created, ...prev])
      return created
    } finally {
      setGeneratingAssessment(false)
    }
  }

  async function handleSubmitAssessment(
    assessment: StoredAssessment,
    answers: Record<number, string>
  ): Promise<StoredAssessment | null> {
    setEvaluatingAssessment(true)
    try {
      const evalRes = await evaluateAssessment(assessment.career_title, assessment.questions, answers)
      setNotice(evalRes.notice)
      const completed = await completeAssessment(userId, assessment, answers, evalRes.data, evalRes.source)
      setAssessments((prev) => prev.map((a) => (a.id === completed.id ? completed : a)))

      // Refresh student context & automatically recalculate Skill Gaps!
      const freshCtx = await loadStudentContext(userId, fullName)
      setStudentCtx(freshCtx)
      const gapRes = await generateSkillGapAnalysis(
        assessment.career_title,
        freshCtx,
        evalRes.data.skill_scores
      )
      const savedGaps = await saveSkillGaps(userId, assessment.career_title, gapRes.data, gapRes.source)
      setGaps(savedGaps)
      return completed
    } finally {
      setEvaluatingAssessment(false)
    }
  }

  async function handleRefreshGaps() {
    if (!studentCtx) return
    setLoadingGaps(true)
    try {
      const latestScores = assessments.find((a) => a.status === "completed")?.result?.skill_scores
      const gapRes = await generateSkillGapAnalysis(targetCareer, studentCtx, latestScores)
      const savedGaps = await saveSkillGaps(userId, targetCareer, gapRes.data, gapRes.source)
      setGaps(savedGaps)
      setNotice(gapRes.notice)
    } finally {
      setLoadingGaps(false)
    }
  }

  async function handleAnalyzeJD(
    company: string,
    jobTitle: string,
    sourceUrl: string | null,
    rawText: string
  ): Promise<StoredJDAnalysis | null> {
    if (!studentCtx) return null
    setAnalyzingJD(true)
    try {
      const res = await analyzeJobDescription(rawText, company, jobTitle, studentCtx)
      setNotice(res.notice)
      const saved = await saveAnalyzedJD(userId, sourceUrl, rawText, res.data, res.source)
      setJdAnalyses((prev) => [saved, ...prev])
      return saved
    } finally {
      setAnalyzingJD(false)
    }
  }

  async function handleAdaptRoadmapFromJD(jd: StoredJDAnalysis) {
    const activeRm = await getActiveRoadmap(userId)
    if (!activeRm) return
    const proposal = await proposeRoadmapAdaptation(
      `Job Description: ${jd.job_title ?? "Role"} @ ${jd.company ?? "Company"}`,
      { missing_skills: jd.missing_skills, company: jd.company, job_title: jd.job_title },
      {
        title: activeRm.title,
        career_title: activeRm.career_title,
        readiness_estimate: activeRm.readiness_estimate,
        week_count: activeRm.phases.flatMap((p) => p.weeks).length,
      }
    )
    await applyRoadmapAdaptation(userId, activeRm, proposal.data)
  }

  const TABS: { id: TabId; label: string; Icon: React.ElementType }[] = [
    { id: "discovery", label: "Career Discovery", Icon: Compass },
    { id: "assessment", label: "Skill Assessment", Icon: ShieldCheck },
    { id: "gaps", label: "Skill-Gap Analysis", Icon: BarChart2 },
    { id: "jd", label: "JD Analyzer", Icon: FileText },
  ]

  return (
    <StudentShell title="Career Intelligence">
      <div className="p-4 md:p-6 space-y-6 max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 bg-violet-100 rounded-xl flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5 text-violet-600" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg font-display font-bold text-navy-900">Career Intelligence</h2>
                <Badge variant="violet" className="text-xs">Target: {targetCareer}</Badge>
              </div>
              <p className="text-sm text-muted-foreground">
                Discover aligned careers, verify skills, diagnose gaps, and benchmark against real job descriptions.
              </p>
            </div>
          </div>
        </div>

        {/* Sub-navigation Tabs */}
        <div className="flex gap-1.5 overflow-x-auto border-b border-border pb-2">
          {TABS.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => switchTab(id)}
              className={cn(
                "flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all",
                activeTab === id
                  ? "bg-primary text-white shadow-sm"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>

        {bootstrapping ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-7 h-7 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">Loading your Career Intelligence workspace…</p>
          </div>
        ) : (
          <>
            {activeTab === "discovery" && (
              <CareerDiscoveryTab
                recommendations={recommendations}
                loading={loadingDiscovery}
                notice={notice}
                onRefresh={handleRefreshDiscovery}
                onSelectTarget={handleSelectTarget}
                onStartAssessment={(career) => {
                  handleSelectTarget(career)
                  switchTab("assessment")
                }}
              />
            )}

            {activeTab === "assessment" && (
              <AdaptiveAssessmentTab
                targetCareer={targetCareer}
                availableCareers={Array.from(new Set([targetCareer, ...recommendations.map((r) => r.career_title)]))}
                assessments={assessments}
                generating={generatingAssessment}
                evaluating={evaluatingAssessment}
                notice={notice}
                onStartAssessment={handleStartAssessment}
                onSubmitAssessment={handleSubmitAssessment}
                onGoToSkillGaps={() => switchTab("gaps")}
              />
            )}

            {activeTab === "gaps" && (
              <SkillGapTab
                targetCareer={targetCareer}
                gaps={gaps}
                loading={loadingGaps}
                notice={notice}
                onRefresh={handleRefreshGaps}
                onTakeAssessment={() => switchTab("assessment")}
              />
            )}

            {activeTab === "jd" && (
              <JobDescriptionTab
                analyses={jdAnalyses}
                analyzing={analyzingJD}
                notice={notice}
                onAnalyze={handleAnalyzeJD}
                onAdaptRoadmapFromJD={handleAdaptRoadmapFromJD}
              />
            )}
          </>
        )}
      </div>
    </StudentShell>
  )
}
