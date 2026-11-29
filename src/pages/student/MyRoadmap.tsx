import React, { useEffect, useState } from "react"
import { useSearchParams, Link } from "react-router-dom"
import {
  Map, CheckCircle2, Circle, Clock, Sparkles, RefreshCw, ChevronDown, ChevronRight,
  Flag, StickyNote, Plus, ExternalLink, AlertTriangle, Loader2, Sliders, Paperclip,
  Calendar, ArrowRight, History
} from "lucide-react"
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import StudentShell from "@/components/layouts/StudentShell"
import { SourceBadge } from "@/components/career-intelligence/SourceBadge"
import { useAuth } from "@/contexts/AuthContext"
import {
  generateCareerRoadmap,
  generateSkillGapAnalysis,
  proposeRoadmapAdaptation,
} from "@/services/aiService"
import {
  addRoadmapNote,
  applyRoadmapAdaptation,
  getActiveRoadmap,
  getAnalyzedJDs,
  getAssessments,
  getSkillGaps,
  loadStudentContext,
  saveGeneratedRoadmap,
  saveSkillGaps,
  updateTaskProgress,
  type StoredRoadmap,
  type StoredRoadmapTask,
} from "@/services/careerDataService"
import type { RoadmapAdaptationProposal } from "@/services/aiSchemas"
import { cn, formatDate } from "@/lib/utils"

const TASK_TYPE_STYLE: Record<StoredRoadmapTask["task_type"], string> = {
  Learn: "bg-violet-50 text-violet-700 border-violet-200",
  Practice: "bg-blue-50 text-blue-700 border-blue-200",
  Build: "bg-amber-50 text-amber-700 border-amber-200",
  Assess: "bg-green-50 text-green-700 border-green-200",
  Research: "bg-cyan-50 text-cyan-700 border-cyan-200",
  Apply: "bg-rose-50 text-rose-700 border-rose-200",
}

export default function MyRoadmap() {
  const { user, profile } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const userId = user?.id ?? "demo-student-001"
  const fullName = profile?.full_name ?? "Priya Sharma"

  const [roadmap, setRoadmap] = useState<StoredRoadmap | null>(null)
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [adapting, setAdapting] = useState(false)
  const [proposal, setProposal] = useState<RoadmapAdaptationProposal | null>(null)
  const [notice, setNotice] = useState<string | undefined>(undefined)

  const [expandedWeekIds, setExpandedWeekIds] = useState<string[]>([])
  const [taskFilter, setTaskFilter] = useState<"all" | "upcoming" | "overdue" | "completed">("all")

  // Evidence editor state
  const [editingTask, setEditingTask] = useState<StoredRoadmapTask | null>(null)
  const [evidenceUrl, setEvidenceUrl] = useState("")
  const [evidenceNote, setEvidenceNote] = useState("")

  // Notes state
  const [noteInput, setNoteInput] = useState("")
  const [addingNote, setAddingNote] = useState(false)

  // Adaptation trigger input
  const [adaptTrigger, setAdaptTrigger] = useState("assessment")
  const [adaptDetail, setAdaptDetail] = useState("")

  async function buildRoadmap(careerOverride?: string) {
    setGenerating(true)
    try {
      const ctx = await loadStudentContext(userId, fullName)
      const careerTitle = careerOverride || ctx.targetCareer || "AI/ML Engineer"
      let gaps = await getSkillGaps(userId)
      if (gaps.length === 0 || careerOverride) {
        const assessments = await getAssessments(userId)
        const latestScores = assessments.find((a) => a.status === "completed")?.result?.skill_scores
        const gapRes = await generateSkillGapAnalysis(careerTitle, ctx, latestScores)
        gaps = await saveSkillGaps(userId, careerTitle, gapRes.data, gapRes.source)
      }
      const jds = await getAnalyzedJDs(userId)
      const gen = await generateCareerRoadmap(
        careerTitle,
        ctx,
        gaps,
        jds.map((j) => ({ company: j.company, job_title: j.job_title, missing_skills: j.missing_skills }))
      )
      setNotice(gen.notice)
      const saved = await saveGeneratedRoadmap(userId, gen.data, gen.source)
      setRoadmap(saved)
      const firstWeekId = saved.phases[0]?.weeks[0]?.id
      if (firstWeekId) setExpandedWeekIds([firstWeekId])
    } finally {
      setGenerating(false)
    }
  }

  useEffect(() => {
    let mounted = true
    async function init() {
      setLoading(true)
      try {
        const shouldRegen = searchParams.get("generate") === "1"
        const careerParam = searchParams.get("career") ?? undefined
        if (shouldRegen) {
          await buildRoadmap(careerParam)
          setSearchParams({})
          return
        }
        let existing = await getActiveRoadmap(userId)
        if (!existing) {
          await buildRoadmap(careerParam)
          return
        }
        if (!mounted) return
        setRoadmap(existing)
        const firstWeekId = existing.phases[0]?.weeks[0]?.id
        if (firstWeekId) setExpandedWeekIds([firstWeekId])
      } finally {
        if (mounted) setLoading(false)
      }
    }
    init()
    return () => {
      mounted = false
    }
  }, [userId])

  async function handleToggleTask(task: StoredRoadmapTask) {
    if (!roadmap) return
    const nextStatus = task.status === "completed" ? "pending" : "completed"
    await updateTaskProgress(userId, roadmap.id, task.id, nextStatus)
    const refreshed = await getActiveRoadmap(userId)
    if (refreshed) setRoadmap(refreshed)
  }

  async function handleSaveEvidence(e: React.FormEvent) {
    e.preventDefault()
    if (!roadmap || !editingTask) return
    await updateTaskProgress(
      userId,
      roadmap.id,
      editingTask.id,
      "completed",
      evidenceUrl.trim() || undefined,
      evidenceNote.trim() || undefined
    )
    const refreshed = await getActiveRoadmap(userId)
    if (refreshed) setRoadmap(refreshed)
    setEditingTask(null)
    setEvidenceUrl("")
    setEvidenceNote("")
  }

  async function handleAddNote(e: React.FormEvent) {
    e.preventDefault()
    if (!roadmap || !noteInput.trim()) return
    setAddingNote(true)
    try {
      await addRoadmapNote(userId, roadmap.id, noteInput.trim())
      const refreshed = await getActiveRoadmap(userId)
      if (refreshed) setRoadmap(refreshed)
      setNoteInput("")
    } finally {
      setAddingNote(false)
    }
  }

  async function handleProposeAdaptation() {
    if (!roadmap) return
    setAdapting(true)
    try {
      const assessments = await getAssessments(userId)
      const latestWeaknesses = assessments.find((a) => a.status === "completed")?.result?.weaknesses ?? []
      const jds = await getAnalyzedJDs(userId)
      const jdMissing = jds[0]?.missing_skills ?? []
      const res = await proposeRoadmapAdaptation(
        adaptTrigger === "assessment"
          ? "latest assessment results"
          : adaptTrigger === "jd"
          ? "target job description"
          : adaptTrigger === "availability"
          ? `weekly availability change (${adaptDetail || "adjusted hours"})`
          : `mentor feedback (${adaptDetail || "focus on applied projects"})`,
        {
          missing_skills: latestWeaknesses.length ? latestWeaknesses : jdMissing.length ? jdMissing : ["System Design"],
          detail: adaptDetail,
        },
        {
          title: roadmap.title,
          career_title: roadmap.career_title,
          readiness_estimate: roadmap.readiness_estimate,
          week_count: roadmap.phases.flatMap((p) => p.weeks).length,
        }
      )
      setProposal(res.data)
      setNotice(res.notice)
    } finally {
      setAdapting(false)
    }
  }

  async function handleAcceptProposal() {
    if (!roadmap || !proposal) return
    const updated = await applyRoadmapAdaptation(userId, roadmap, proposal)
    setRoadmap(updated)
    setProposal(null)
  }

  function toggleWeek(weekId: string) {
    setExpandedWeekIds((prev) =>
      prev.includes(weekId) ? prev.filter((id) => id !== weekId) : [...prev, weekId]
    )
  }

  if (loading || generating) {
    return (
      <StudentShell title="My Roadmap">
        <div className="py-24 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">
            {generating ? "Generating your personalized adaptive roadmap…" : "Loading your roadmap…"}
          </p>
        </div>
      </StudentShell>
    )
  }

  if (!roadmap) return null

  const allTasks = roadmap.phases.flatMap((p) => p.weeks.flatMap((w) => w.tasks))
  const completedCount = allTasks.filter((t) => t.status === "completed").length
  const totalCount = allTasks.length
  const overallPct = totalCount ? Math.round((completedCount / totalCount) * 100) : 0
  const todayStr = new Date().toISOString().slice(0, 10)

  const skillChartData = roadmap.target_skills.slice(0, 6).map((skill) => {
    const relatedTasks = roadmap.phases
      .flatMap((p) => p.weeks)
      .filter((w) => w.skills.some((s) => s.toLowerCase().includes(skill.toLowerCase())))
      .flatMap((w) => w.tasks)
    const done = relatedTasks.filter((t) => t.status === "completed").length
    const pct = relatedTasks.length ? Math.round((done / relatedTasks.length) * 100) : overallPct
    return { skill, Progress: pct }
  })

  const filterTask = (t: StoredRoadmapTask) => {
    if (taskFilter === "completed") return t.status === "completed"
    if (taskFilter === "upcoming") return t.status !== "completed" && (!t.due_date || t.due_date >= todayStr)
    if (taskFilter === "overdue") return t.status !== "completed" && !!t.due_date && t.due_date < todayStr
    return true
  }

  return (
    <StudentShell title="My Roadmap">
      <div className="p-4 md:p-6 space-y-6 max-w-6xl mx-auto">
        {/* Level 1: Overall Career Roadmap Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <Map className="w-5 h-5 text-primary" />
              <h2 className="text-xl font-display font-bold text-navy-900">{roadmap.title}</h2>
              <Badge variant="violet">{roadmap.starting_level}</Badge>
              <SourceBadge isDemo={roadmap.is_demo} notice={notice} />
            </div>
            <p className="text-sm text-muted-foreground">
              {roadmap.duration_weeks}-week adaptive plan · Target readiness baseline:{" "}
              <strong className="text-navy-900">{roadmap.readiness_estimate}%</strong> · {completedCount}/{totalCount} tasks completed
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" asChild>
              <Link to="/student/career-intelligence">Career Intelligence</Link>
            </Button>
            <Button size="sm" variant="outline" onClick={() => buildRoadmap()} disabled={generating}>
              <RefreshCw className="w-3.5 h-3.5 mr-1.5" /> Regenerate Roadmap
            </Button>
          </div>
        </div>

        {/* Overall Progress & Objectives */}
        <Card className="bg-gradient-to-r from-violet-50/80 to-indigo-50/70 border-violet-200">
          <CardContent className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-navy-900">Overall Roadmap Completion</span>
              <span className="text-lg font-bold text-primary">{overallPct}%</span>
            </div>
            <Progress value={overallPct} className="h-2" />
            <div className="grid md:grid-cols-3 gap-3 pt-1">
              {roadmap.objectives.slice(0, 3).map((obj, idx) => (
                <div key={idx} className="bg-white/80 rounded-lg p-3 border border-violet-100 text-xs text-navy-800 flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
                  <span>{obj}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Visual Phase Timeline */}
        <div className="grid sm:grid-cols-3 gap-3">
          {roadmap.phases.map((phase) => {
            const phaseTasks = phase.weeks.flatMap((w) => w.tasks)
            const phaseDone = phaseTasks.filter((t) => t.status === "completed").length
            const pct = phaseTasks.length ? Math.round((phaseDone / phaseTasks.length) * 100) : 0
            return (
              <Card key={phase.id} className="border-border">
                <CardContent className="p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <Badge variant={pct === 100 ? "green" : "violet"} className="text-[10px]">
                      Phase {phase.phase_index}
                    </Badge>
                    <span className="text-xs font-bold text-navy-900">{pct}%</span>
                  </div>
                  <h3 className="font-semibold text-sm text-navy-900">{phase.title}</h3>
                  <p className="text-xs text-muted-foreground line-clamp-2">{phase.description}</p>
                  <Progress value={pct} className="h-1.5" />
                  <div className="text-[11px] text-muted-foreground flex items-center gap-1 pt-1">
                    <Flag className="w-3 h-3 text-primary" /> {phase.milestone_summary}
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>

        <div className="grid lg:grid-cols-12 gap-6">
          {/* Left 8 Cols: Phases -> Expandable Weeks -> Tasks */}
          <div className="lg:col-span-8 space-y-5">
            {/* Task Filter Bar */}
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h3 className="text-sm font-semibold text-navy-900">Weekly Learning Roadmap & Tasks</h3>
              <div className="flex gap-1.5">
                {(["all", "upcoming", "overdue", "completed"] as const).map((f) => (
                  <Button
                    key={f}
                    size="sm"
                    variant={taskFilter === f ? "default" : "outline"}
                    className="h-7 text-xs capitalize"
                    onClick={() => setTaskFilter(f)}
                  >
                    {f}
                  </Button>
                ))}
              </div>
            </div>

            {roadmap.phases.map((phase) => (
              <div key={phase.id} className="space-y-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-primary">
                    Phase {phase.phase_index}
                  </span>
                  <span className="text-sm font-semibold text-navy-900">{phase.title}</span>
                </div>

                {phase.weeks.map((week) => {
                  const isOpen = expandedWeekIds.includes(week.id)
                  const visibleTasks = week.tasks.filter(filterTask)
                  const weekDone = week.tasks.filter((t) => t.status === "completed").length

                  return (
                    <Card key={week.id} className="overflow-hidden">
                      <button
                        type="button"
                        onClick={() => toggleWeek(week.id)}
                        className="w-full text-left p-4 flex items-center justify-between gap-3 hover:bg-muted/30 transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={cn(
                              "w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0",
                              weekDone === week.tasks.length && week.tasks.length > 0
                                ? "bg-green-100 text-green-700"
                                : "bg-primary/10 text-primary"
                            )}
                          >
                            W{week.week_number}
                          </div>
                          <div className="min-w-0">
                            <h4 className="font-semibold text-sm text-navy-900 truncate">{week.theme}</h4>
                            <p className="text-xs text-muted-foreground">
                              {weekDone}/{week.tasks.length} tasks · ~{week.estimated_hours}h · Skills: {week.skills.join(", ")}
                            </p>
                          </div>
                        </div>
                        {isOpen ? (
                          <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                        )}
                      </button>

                      {isOpen && (
                        <div className="border-t border-border p-4 space-y-4 bg-muted/10">
                          {/* Week Objectives & Checkpoint */}
                          <div className="grid sm:grid-cols-2 gap-3 text-xs">
                            <div className="p-3 bg-card rounded-lg border border-border">
                              <span className="font-semibold text-navy-900 block mb-1">Week Objectives</span>
                              <ul className="space-y-1 text-muted-foreground">
                                {week.objectives.map((o, i) => (
                                  <li key={i}>• {o}</li>
                                ))}
                              </ul>
                            </div>
                            <div className="p-3 bg-card rounded-lg border border-border">
                              <span className="font-semibold text-navy-900 block mb-1">Weekly Checkpoint</span>
                              <p className="text-muted-foreground">{week.checkpoint}</p>
                            </div>
                          </div>

                          {/* Tasks */}
                          <div className="space-y-2.5">
                            {visibleTasks.length === 0 ? (
                              <p className="text-xs text-muted-foreground text-center py-3">
                                No tasks match the "{taskFilter}" filter in this week.
                              </p>
                            ) : (
                              visibleTasks.map((task) => {
                                const done = task.status === "completed"
                                return (
                                  <div
                                    key={task.id}
                                    className={cn(
                                      "p-3.5 rounded-xl border bg-card space-y-2 transition-all",
                                      done ? "border-green-200 bg-green-50/20" : "border-border"
                                    )}
                                  >
                                    <div className="flex items-start gap-3">
                                      <button
                                        type="button"
                                        onClick={() => handleToggleTask(task)}
                                        className="mt-0.5 shrink-0"
                                        aria-label="Toggle task completion"
                                      >
                                        {done ? (
                                          <CheckCircle2 className="w-5 h-5 text-green-600" />
                                        ) : (
                                          <Circle className="w-5 h-5 text-muted-foreground hover:text-primary" />
                                        )}
                                      </button>

                                      <div className="flex-1 min-w-0 space-y-1">
                                        <div className="flex items-center gap-2 flex-wrap">
                                          <span
                                            className={cn(
                                              "text-sm font-semibold",
                                              done ? "line-through text-muted-foreground" : "text-navy-900"
                                            )}
                                          >
                                            {task.title}
                                          </span>
                                          <span
                                            className={cn(
                                              "text-[10px] font-semibold px-2 py-0.5 rounded-full border",
                                              TASK_TYPE_STYLE[task.task_type]
                                            )}
                                          >
                                            {task.task_type}
                                          </span>
                                          <Badge variant="outline" className="text-[10px]">{task.difficulty}</Badge>
                                        </div>
                                        <p className="text-xs text-muted-foreground">{task.description}</p>
                                        <p className="text-[11px] text-navy-800">
                                          <strong>Done when:</strong> {task.completion_criteria}
                                        </p>

                                        {/* Resources */}
                                        {task.resources.length > 0 && (
                                          <div className="flex flex-wrap gap-2 pt-1">
                                            {task.resources.map((r, i) => (
                                              <span
                                                key={i}
                                                className="inline-flex items-center gap-1 text-[11px] bg-muted px-2 py-0.5 rounded text-muted-foreground"
                                              >
                                                {r.url ? (
                                                  <a
                                                    href={r.url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="text-primary hover:underline inline-flex items-center gap-1"
                                                  >
                                                    {r.title} <ExternalLink className="w-2.5 h-2.5" />
                                                  </a>
                                                ) : (
                                                  <span>{r.title}</span>
                                                )}
                                                {!r.verified && (
                                                  <span className="text-amber-600 font-medium">(unverified)</span>
                                                )}
                                              </span>
                                            ))}
                                          </div>
                                        )}

                                        {/* Evidence */}
                                        {task.evidence_url && (
                                          <div className="text-[11px] text-green-700 flex items-center gap-1 pt-1">
                                            <Paperclip className="w-3 h-3" />
                                            Evidence attached:{" "}
                                            <a href={task.evidence_url} target="_blank" rel="noopener noreferrer" className="underline">
                                              {task.evidence_url}
                                            </a>
                                          </div>
                                        )}
                                      </div>

                                      <div className="text-right shrink-0 space-y-1.5">
                                        <div className="text-xs text-muted-foreground flex items-center gap-1 justify-end">
                                          <Clock className="w-3 h-3" /> {task.duration_minutes}m
                                        </div>
                                        {task.due_date && (
                                          <div className="text-[10px] text-muted-foreground flex items-center gap-1 justify-end">
                                            <Calendar className="w-2.5 h-2.5" /> {task.due_date}
                                          </div>
                                        )}
                                        <Button
                                          size="sm"
                                          variant="ghost"
                                          className="h-6 text-[11px] px-2"
                                          onClick={() => {
                                            setEditingTask(task)
                                            setEvidenceUrl(task.evidence_url ?? "")
                                            setEvidenceNote(task.evidence_note ?? "")
                                          }}
                                        >
                                          <Paperclip className="w-3 h-3 mr-1" /> Evidence
                                        </Button>
                                      </div>
                                    </div>
                                  </div>
                                )
                              })
                            )}
                          </div>
                        </div>
                      )}
                    </Card>
                  )
                })}
              </div>
            ))}
          </div>

          {/* Right 4 Cols: Adaptive Engine, Milestones, Skill Chart, Notes */}
          <div className="lg:col-span-4 space-y-5">
            {/* Evidence Submission Modal Card */}
            {editingTask && (
              <Card className="border-primary shadow-md">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold">Attach Task Evidence</CardTitle>
                  <p className="text-xs text-muted-foreground">{editingTask.title}</p>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSaveEvidence} className="space-y-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Proof URL (GitHub, Demo, Doc)</Label>
                      <Input
                        placeholder="https://github.com/..."
                        value={evidenceUrl}
                        onChange={(e) => setEvidenceUrl(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Reflection / Notes</Label>
                      <Textarea
                        rows={2}
                        placeholder="What did you build or learn?"
                        value={evidenceNote}
                        onChange={(e) => setEvidenceNote(e.target.value)}
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" type="submit">Save & Mark Done</Button>
                      <Button size="sm" type="button" variant="outline" onClick={() => setEditingTask(null)}>
                        Cancel
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            )}

            {/* Adaptive Roadmap Engine */}
            <Card className="border-violet-200">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-primary" /> Adaptive Roadmap Engine
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-xs text-muted-foreground">
                  Adapt your plan without losing completed progress. Choose a trigger to preview proposed updates:
                </p>
                <select
                  value={adaptTrigger}
                  onChange={(e) => setAdaptTrigger(e.target.value)}
                  className="w-full h-9 rounded-lg border border-input bg-background px-3 text-xs"
                >
                  <option value="assessment">Latest Assessment Results</option>
                  <option value="jd">Analyzed Job Description</option>
                  <option value="availability">Weekly Availability Change</option>
                  <option value="mentor">Mentor Feedback</option>
                </select>
                {(adaptTrigger === "availability" || adaptTrigger === "mentor") && (
                  <Input
                    placeholder={adaptTrigger === "availability" ? "e.g. 6 hours/week" : "e.g. Focus more on SQL & testing"}
                    value={adaptDetail}
                    onChange={(e) => setAdaptDetail(e.target.value)}
                    className="text-xs h-8"
                  />
                )}
                <Button size="sm" className="w-full" onClick={handleProposeAdaptation} disabled={adapting}>
                  {adapting ? (
                    <><Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> Analyzing…</>
                  ) : (
                    <><Sparkles className="w-3.5 h-3.5 mr-1.5" /> Propose Adaptation</>
                  )}
                </Button>

                {proposal && (
                  <div className="p-3 rounded-xl bg-violet-50 border border-violet-200 space-y-2.5 mt-2">
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-semibold text-navy-900">{proposal.summary}</p>
                        <p className="text-[11px] text-muted-foreground mt-0.5">{proposal.reason}</p>
                      </div>
                    </div>
                    <ul className="space-y-1.5">
                      {proposal.proposed_changes.map((c) => (
                        <li key={c.id} className="text-[11px] bg-white rounded p-2 border border-violet-100">
                          <strong className="text-navy-900">{c.title}</strong>
                          <p className="text-muted-foreground">{c.description}</p>
                        </li>
                      ))}
                    </ul>
                    <div className="flex gap-2">
                      <Button size="sm" className="flex-1 h-7 text-xs" onClick={handleAcceptProposal}>
                        Accept Changes
                      </Button>
                      <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => setProposal(null)}>
                        Dismiss
                      </Button>
                    </div>
                  </div>
                )}

                {roadmap.adaptation_history.length > 0 && (
                  <div className="pt-2 border-t border-border space-y-1.5">
                    <p className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1">
                      <History className="w-3 h-3" /> Recent Adaptations
                    </p>
                    {roadmap.adaptation_history.slice(0, 2).map((h, i) => (
                      <div key={i} className="text-[11px] text-muted-foreground">
                        • <span className="text-navy-800 font-medium">{h.summary}</span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Milestones */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Flag className="w-4 h-4 text-primary" /> Milestones
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {roadmap.milestones.map((ms) => (
                  <div key={ms.id} className="flex items-start gap-2.5 p-2.5 rounded-lg bg-muted/40">
                    <CheckCircle2
                      className={cn("w-4 h-4 shrink-0 mt-0.5", ms.is_achieved ? "text-green-600" : "text-muted-foreground/40")}
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-navy-900">{ms.title}</p>
                      <p className="text-[11px] text-muted-foreground">Week {ms.target_week} · {ms.description}</p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Skill Coverage Chart */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold">Skill Coverage</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={160}>
                  <BarChart data={skillChartData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                    <XAxis dataKey="skill" tick={{ fontSize: 10 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
                    <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8 }} />
                    <Bar dataKey="Progress" fill="#8b5cf6" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Persistent Roadmap Notes */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <StickyNote className="w-4 h-4 text-primary" /> Learning Notes
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <form onSubmit={handleAddNote} className="flex gap-2">
                  <Input
                    placeholder="Add a study note or reflection..."
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    className="text-xs h-8"
                  />
                  <Button size="sm" type="submit" className="h-8 px-2.5" disabled={addingNote || !noteInput.trim()}>
                    <Plus className="w-3.5 h-3.5" />
                  </Button>
                </form>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {roadmap.notes.length === 0 ? (
                    <p className="text-xs text-muted-foreground text-center py-2">No notes yet</p>
                  ) : (
                    roadmap.notes.map((n) => (
                      <div key={n.id} className="p-2.5 rounded-lg bg-muted/40 text-xs space-y-1">
                        <p className="text-navy-800">{n.content}</p>
                        <span className="text-[10px] text-muted-foreground block">{formatDate(n.created_at)}</span>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Pipeline Link */}
            <Button variant="outline" size="sm" className="w-full" asChild>
              <Link to="/student/proof-lab">
                Add Completed Projects to Proof Lab <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </StudentShell>
  )
}
