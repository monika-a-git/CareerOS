import React, { useEffect, useState } from "react"
import {
  Play, Clock, CheckCircle2, XCircle, ChevronLeft, ChevronRight,
  RotateCcw, Award, AlertTriangle, Loader2, ArrowRight, History, ShieldCheck
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { SourceBadge } from "./SourceBadge"
import type { StoredAssessment } from "@/services/careerDataService"
import { formatDate, cn } from "@/lib/utils"

interface Props {
  targetCareer: string
  availableCareers: string[]
  assessments: StoredAssessment[]
  generating: boolean
  evaluating: boolean
  notice?: string
  onStartAssessment: (careerTitle: string) => Promise<StoredAssessment | null>
  onSubmitAssessment: (assessment: StoredAssessment, answers: Record<number, string>) => Promise<StoredAssessment | null>
  onGoToSkillGaps: () => void
}

export default function AdaptiveAssessmentTab({
  targetCareer,
  availableCareers,
  assessments,
  generating,
  evaluating,
  notice,
  onStartAssessment,
  onSubmitAssessment,
  onGoToSkillGaps,
}: Props) {
  const [selectedCareer, setSelectedCareer] = useState(targetCareer)
  const [activeAssessment, setActiveAssessment] = useState<StoredAssessment | null>(null)
  const [currentIdx, setCurrentIdx] = useState(0)
  const [answers, setAnswers] = useState<Record<number, string>>({})
  const [secondsLeft, setSecondsLeft] = useState(15 * 60)
  const [viewingResult, setViewingResult] = useState<StoredAssessment | null>(
    assessments.find((a) => a.status === "completed") ?? null
  )

  useEffect(() => {
    setSelectedCareer(targetCareer)
  }, [targetCareer])

  useEffect(() => {
    if (!activeAssessment || activeAssessment.status !== "in_progress") return
    const timer = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0))
    }, 1000)
    return () => clearInterval(timer)
  }, [activeAssessment])

  async function handleStart() {
    const created = await onStartAssessment(selectedCareer)
    if (created) {
      setActiveAssessment(created)
      setViewingResult(null)
      setCurrentIdx(0)
      setAnswers({})
      setSecondsLeft(created.duration_minutes * 60)
    }
  }

  async function handleSubmit() {
    if (!activeAssessment) return
    const completed = await onSubmitAssessment(activeAssessment, answers)
    if (completed) {
      setActiveAssessment(null)
      setViewingResult(completed)
    }
  }

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60)
    const s = sec % 60
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
  }

  // Active Quiz View
  if (activeAssessment) {
    const questions = activeAssessment.questions
    const q = questions[currentIdx]
    const answeredCount = questions.filter((item) => (answers[item.question_index] ?? "").trim().length > 0).length
    const progressPct = Math.round((answeredCount / Math.max(1, questions.length)) * 100)

    return (
      <div className="space-y-5 max-w-3xl mx-auto">
        <Card className="border-primary/30">
          <CardHeader className="pb-3 border-b border-border/60">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div>
                <div className="flex items-center gap-2">
                  <Badge variant="violet">{activeAssessment.career_title}</Badge>
                  <Badge variant="outline" className="capitalize">{q.question_type}</Badge>
                  <Badge variant={q.difficulty === "hard" ? "amber" : "secondary"} className="capitalize">
                    {q.difficulty}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground mt-1.5">
                  Skill tested: <span className="font-semibold text-navy-900">{q.skill_tag}</span>
                </p>
              </div>
              <div className="flex items-center gap-2 text-sm font-mono font-semibold text-navy-900 bg-muted px-3 py-1.5 rounded-lg">
                <Clock className="w-4 h-4 text-primary" />
                {formatTimer(secondsLeft)}
              </div>
            </div>
            <div className="pt-3 space-y-1.5">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Question {currentIdx + 1} of {questions.length}</span>
                <span>{answeredCount}/{questions.length} answered ({progressPct}%)</span>
              </div>
              <Progress value={progressPct} className="h-1.5" />
            </div>
          </CardHeader>

          <CardContent className="p-6 space-y-5">
            {/* Question Navigation Pills */}
            <div className="flex flex-wrap gap-1.5">
              {questions.map((item, idx) => {
                const hasAns = (answers[item.question_index] ?? "").trim().length > 0
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    className={cn(
                      "w-8 h-8 rounded-lg text-xs font-semibold border transition-all",
                      idx === currentIdx
                        ? "bg-primary text-white border-primary"
                        : hasAns
                        ? "bg-green-50 text-green-700 border-green-200"
                        : "bg-background text-muted-foreground border-border hover:border-primary/40"
                    )}
                  >
                    {idx + 1}
                  </button>
                )
              })}
            </div>

            {/* Prompt */}
            <div className="space-y-3">
              <h3 className="text-base font-semibold text-navy-900 leading-relaxed">{q.prompt}</h3>

              {(q.question_type === "mcq" || q.question_type === "scenario") && q.options.length > 0 ? (
                <div className="space-y-2.5">
                  {q.options.map((opt) => {
                    const selected = answers[q.question_index] === opt
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setAnswers((prev) => ({ ...prev, [q.question_index]: opt }))}
                        className={cn(
                          "w-full text-left p-3.5 rounded-xl border-2 text-sm transition-all",
                          selected
                            ? "border-primary bg-primary/5 text-navy-900 font-medium"
                            : "border-border hover:border-primary/40 text-navy-800"
                        )}
                      >
                        {opt}
                      </button>
                    )
                  })}
                </div>
              ) : (
                <div className="space-y-2">
                  <Textarea
                    rows={q.question_type === "coding" ? 7 : 4}
                    placeholder={
                      q.question_type === "coding"
                        ? "Write your code solution here..."
                        : "Write your conceptual explanation here..."
                    }
                    className={q.question_type === "coding" ? "font-mono text-xs" : ""}
                    value={answers[q.question_index] ?? ""}
                    onChange={(e) => setAnswers((prev) => ({ ...prev, [q.question_index]: e.target.value }))}
                  />
                </div>
              )}
            </div>

            {/* Nav Buttons */}
            <div className="flex items-center justify-between pt-3 border-t border-border">
              <Button
                variant="outline"
                size="sm"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              >
                <ChevronLeft className="w-4 h-4 mr-1" /> Previous
              </Button>

              <div className="flex gap-2">
                {currentIdx < questions.length - 1 ? (
                  <Button size="sm" onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}>
                    Next <ChevronRight className="w-4 h-4 ml-1" />
                  </Button>
                ) : (
                  <Button size="sm" onClick={handleSubmit} disabled={evaluating}>
                    {evaluating ? (
                      <><Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> Evaluating…</>
                    ) : (
                      <>Submit Assessment <CheckCircle2 className="w-4 h-4 ml-1.5" /></>
                    )}
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Intro & Launcher */}
      <Card>
        <CardContent className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-2 max-w-xl">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-primary" />
              <h3 className="font-display font-bold text-navy-900 text-base">Adaptive Skill Assessment</h3>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Verify your skills with career-specific MCQ, scenario, conceptual, and coding challenges.
              Verified scores automatically upgrade your profile from <strong>Self-Reported</strong> to{" "}
              <strong>Assessment-Verified</strong> and recalibrate your Skill Gaps & Roadmap.
            </p>
            <div className="flex flex-wrap gap-3 text-xs text-muted-foreground pt-1">
              <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> ~15 min</span>
              <span>· 4–5 adaptive questions</span>
              <span>· Instant feedback & strengths analysis</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
            <Select value={selectedCareer} onValueChange={setSelectedCareer}>
              <SelectTrigger className="w-52">
                <SelectValue placeholder="Select career" />
              </SelectTrigger>
              <SelectContent>
                {availableCareers.map((c) => (
                  <SelectItem key={c} value={c}>{c}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button onClick={handleStart} disabled={generating}>
              {generating ? (
                <><Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> Generating…</>
              ) : (
                <><Play className="w-4 h-4 mr-1.5" /> Start Assessment</>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Latest / Selected Result */}
      {viewingResult?.result && (
        <Card className="border-primary/30">
          <CardHeader className="pb-3 border-b border-border/60">
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <CardTitle className="text-base">{viewingResult.career_title} — Assessment Results</CardTitle>
                  <SourceBadge isDemo={viewingResult.result.is_demo} notice={notice} />
                </div>
                <p className="text-xs text-muted-foreground">
                  Completed {viewingResult.completed_at ? formatDate(viewingResult.completed_at) : "Recently"}
                </p>
              </div>
              <div className="text-right">
                <div className="text-3xl font-bold text-primary">{viewingResult.result.overall_score}%</div>
                <div className="text-xs text-muted-foreground">Overall Score</div>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-6 space-y-5">
            <p className="text-sm text-navy-800 leading-relaxed">{viewingResult.result.summary}</p>

            {/* Verified Skill Scores */}
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2.5">
                Assessment-Verified Skill Scores
              </p>
              <div className="grid sm:grid-cols-2 gap-3">
                {Object.entries(viewingResult.result.skill_scores).map(([skill, score]) => (
                  <div key={skill} className="p-3 bg-muted/40 rounded-lg space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold text-navy-900">{skill}</span>
                      <span className={score >= 70 ? "text-green-600 font-bold" : "text-amber-600 font-bold"}>
                        {score}%
                      </span>
                    </div>
                    <Progress value={score} className="h-1.5" />
                  </div>
                ))}
              </div>
            </div>

            {/* Strengths & Weaknesses */}
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-green-50/60 border border-green-200 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-green-800">
                  <Award className="w-4 h-4" /> Strengths
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {viewingResult.result.strengths.map((s) => (
                    <Badge key={s} variant="green" className="text-xs">{s}</Badge>
                  ))}
                </div>
              </div>
              <div className="p-4 rounded-xl bg-amber-50/60 border border-amber-200 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-800">
                  <AlertTriangle className="w-4 h-4" /> Areas to Strengthen
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {viewingResult.result.weaknesses.map((w) => (
                    <Badge key={w} variant="amber" className="text-xs">{w}</Badge>
                  ))}
                </div>
              </div>
            </div>

            {/* Question-by-Question Feedback */}
            {viewingResult.result.question_feedback.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  Detailed Question Feedback
                </p>
                <div className="space-y-2">
                  {viewingResult.result.question_feedback.map((fb) => {
                    const q = viewingResult.questions.find((x) => x.question_index === fb.question_index)
                    return (
                      <div key={fb.question_index} className="p-3 border border-border rounded-lg text-xs space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-navy-900 flex items-center gap-1.5">
                            {fb.is_correct ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-green-600" />
                            ) : (
                              <XCircle className="w-3.5 h-3.5 text-destructive" />
                            )}
                            Q{fb.question_index}: {q?.skill_tag}
                          </span>
                          <Badge variant={fb.is_correct ? "green" : "amber"}>{fb.score}%</Badge>
                        </div>
                        <p className="text-muted-foreground leading-relaxed">{fb.feedback}</p>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-2.5 pt-2 border-t border-border">
              <Button size="sm" variant="outline" onClick={handleStart} disabled={generating}>
                <RotateCcw className="w-3.5 h-3.5 mr-1.5" /> Retake Assessment
              </Button>
              <Button size="sm" onClick={onGoToSkillGaps}>
                View Updated Skill Gaps <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Assessment History */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <History className="w-4 h-4 text-primary" /> Assessment History
          </CardTitle>
        </CardHeader>
        <CardContent>
          {assessments.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">
              No assessments taken yet. Start one above to verify your skills!
            </p>
          ) : (
            <div className="space-y-2">
              {assessments.map((a) => (
                <div
                  key={a.id}
                  onClick={() => a.result && setViewingResult(a)}
                  className="flex items-center justify-between p-3 rounded-lg border border-border hover:bg-muted/40 cursor-pointer transition-colors"
                >
                  <div>
                    <p className="text-sm font-medium text-navy-900">{a.career_title}</p>
                    <p className="text-xs text-muted-foreground">
                      {a.total_questions} questions · {formatDate(a.started_at)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {a.result ? (
                      <Badge variant={a.result.overall_score >= 70 ? "green" : "amber"}>
                        {a.result.overall_score}%
                      </Badge>
                    ) : (
                      <Badge variant="outline">In Progress</Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

