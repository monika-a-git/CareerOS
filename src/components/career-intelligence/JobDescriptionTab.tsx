import React, { useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  FileText, Link2, Sparkles, Loader2, CheckCircle2, AlertCircle,
  ArrowRight, Building2, Briefcase
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Progress } from "@/components/ui/progress"
import { SourceBadge } from "./SourceBadge"
import { fetchJobDescriptionFromUrl } from "@/services/aiService"
import type { StoredJDAnalysis } from "@/services/careerDataService"

interface Props {
  analyses: StoredJDAnalysis[]
  analyzing: boolean
  notice?: string
  onAnalyze: (company: string, jobTitle: string, url: string | null, rawText: string) => Promise<StoredJDAnalysis | null>
  onAdaptRoadmapFromJD: (jd: StoredJDAnalysis) => void
}

const SAMPLE_JD = `We are hiring a Machine Learning Engineer Intern to join our Applied AI team.
Responsibilities:
- Design, train, and evaluate NLP and recommendation models using Python and PyTorch.
- Build scalable SQL data pipelines and feature stores.
- Containerize inference microservices with Docker and FastAPI.
Qualifications:
- Pursuing B.Tech/M.Tech in Computer Science or related field.
- Strong proficiency in Python, SQL, and Git.
- Experience with Docker, FastAPI, or AWS is preferred.`

export default function JobDescriptionTab({
  analyses,
  analyzing,
  notice,
  onAnalyze,
  onAdaptRoadmapFromJD,
}: Props) {
  const navigate = useNavigate()
  const [company, setCompany] = useState("")
  const [jobTitle, setJobTitle] = useState("")
  const [sourceUrl, setSourceUrl] = useState("")
  const [rawText, setRawText] = useState("")
  const [fetchingUrl, setFetchingUrl] = useState(false)
  const [urlNotice, setUrlNotice] = useState<string | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(analyses[0]?.id ?? null)

  const active = analyses.find((a) => a.id === selectedId) ?? analyses[0] ?? null

  async function handleFetchUrl() {
    if (!sourceUrl.trim()) return
    setFetchingUrl(true)
    setUrlNotice(null)
    const res = await fetchJobDescriptionFromUrl(sourceUrl.trim())
    setFetchingUrl(false)
    if (res.ok && res.text) {
      setRawText(res.text)
      setUrlNotice("Job description extracted from URL. Review and click Analyze.")
    } else {
      setUrlNotice(res.error ?? "Could not fetch URL. Please paste the job description text below.")
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!rawText.trim()) return
    const result = await onAnalyze(company.trim(), jobTitle.trim(), sourceUrl.trim() || null, rawText.trim())
    if (result) {
      setSelectedId(result.id)
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Input Form */}
        <Card className="lg:col-span-5">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <FileText className="w-4 h-4 text-primary" /> Analyze a Job Description
              </CardTitle>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 text-xs"
                onClick={() => {
                  setCompany("Razorpay")
                  setJobTitle("ML Engineer Intern")
                  setRawText(SAMPLE_JD)
                }}
              >
                Load Sample JD
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Company</Label>
                  <Input placeholder="e.g. Google" value={company} onChange={(e) => setCompany(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>Job Title</Label>
                  <Input placeholder="e.g. ML Engineer" value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Job Posting URL (optional)</Label>
                <div className="flex gap-2">
                  <Input
                    placeholder="https://careers.company.com/job/..."
                    value={sourceUrl}
                    onChange={(e) => setSourceUrl(e.target.value)}
                  />
                  <Button type="button" variant="outline" size="sm" onClick={handleFetchUrl} disabled={fetchingUrl || !sourceUrl.trim()}>
                    {fetchingUrl ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Link2 className="w-3.5 h-3.5" />}
                  </Button>
                </div>
                {urlNotice && (
                  <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-md p-2">{urlNotice}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label>Job Description Text *</Label>
                <Textarea
                  rows={8}
                  required
                  placeholder="Paste the full job description here..."
                  value={rawText}
                  onChange={(e) => setRawText(e.target.value)}
                />
              </div>

              <Button type="submit" className="w-full" disabled={analyzing || !rawText.trim()}>
                {analyzing ? (
                  <><Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> Analyzing JD…</>
                ) : (
                  <><Sparkles className="w-4 h-4 mr-1.5" /> Analyze Job Match</>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Analysis Output */}
        <div className="lg:col-span-7 space-y-4">
          {active ? (
            <Card>
              <CardHeader className="pb-3 border-b border-border/60">
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <CardTitle className="text-base">
                        {active.job_title || "Target Role"} · {active.company || "Company"}
                      </CardTitle>
                      <SourceBadge isDemo={active.is_demo} notice={notice} />
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-primary">{active.match_estimate}%</div>
                    <div className="text-xs text-muted-foreground">Profile Match</div>
                  </div>
                </div>
                <Progress value={active.match_estimate} className="h-1.5 mt-2" />
              </CardHeader>

              <CardContent className="p-6 space-y-5">
                {/* Matched vs Missing */}
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                      Matched Skills ({active.matched_skills.length})
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {active.matched_skills.length ? (
                        active.matched_skills.map((s) => <Badge key={s} variant="green">{s}</Badge>)
                      ) : (
                        <span className="text-xs text-muted-foreground">None matched yet</span>
                      )}
                    </div>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                      Missing Skills ({active.missing_skills.length})
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {active.missing_skills.length ? (
                        active.missing_skills.map((s) => <Badge key={s} variant="amber">{s}</Badge>)
                      ) : (
                        <span className="text-xs text-green-600 font-medium">All required skills matched!</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Preferred Skills & Responsibilities */}
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="p-3 bg-muted/40 rounded-lg space-y-1.5">
                    <p className="text-xs font-semibold text-navy-900">Preferred Skills</p>
                    <div className="flex flex-wrap gap-1">
                      {active.preferred_skills.map((s) => (
                        <Badge key={s} variant="outline" className="text-[10px]">{s}</Badge>
                      ))}
                    </div>
                  </div>
                  <div className="p-3 bg-muted/40 rounded-lg space-y-1.5">
                    <p className="text-xs font-semibold text-navy-900">Qualifications</p>
                    <ul className="space-y-1 text-xs text-muted-foreground">
                      {active.qualifications.slice(0, 3).map((q, i) => (
                        <li key={i}>• {q}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Recommended Actions */}
                <div>
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                    Recommended Actions
                  </p>
                  <ul className="space-y-1.5">
                    {active.recommended_actions.map((act, i) => (
                      <li key={i} className="flex items-start gap-2 text-xs text-navy-800">
                        <CheckCircle2 className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
                        {act}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Proposed Roadmap Modifications */}
                {Array.isArray(active.roadmap_modifications) && active.roadmap_modifications.length > 0 && (
                  <div className="p-4 rounded-xl bg-violet-50/70 border border-violet-200 space-y-3">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-violet-900">
                        <AlertCircle className="w-4 h-4 text-primary" /> Suggested Roadmap Modifications
                      </div>
                      <Button
                        size="sm"
                        onClick={() => {
                          onAdaptRoadmapFromJD(active)
                          navigate("/student/roadmap")
                        }}
                      >
                        Apply to Roadmap <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                      </Button>
                    </div>
                    <div className="space-y-2">
                      {(active.roadmap_modifications as { title: string; reason: string; skill: string }[]).map((m, i) => (
                        <div key={i} className="text-xs bg-white/80 rounded-lg p-2.5 border border-violet-100">
                          <span className="font-semibold text-navy-900">{m.title}</span>
                          <p className="text-muted-foreground mt-0.5">{m.reason}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ) : (
            <Card className="h-full min-h-[320px] flex items-center justify-center">
              <div className="text-center space-y-2 p-6">
                <Briefcase className="w-10 h-10 text-muted-foreground/30 mx-auto" />
                <p className="text-sm text-muted-foreground">
                  Paste a job description (or click "Load Sample JD") to extract skills, estimate match, and adapt your roadmap.
                </p>
              </div>
            </Card>
          )}

          {/* Previous Analyses */}
          {analyses.length > 1 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  Previously Analyzed Roles
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {analyses.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => setSelectedId(a.id)}
                    className="w-full flex items-center justify-between p-2.5 rounded-lg border border-border hover:bg-muted/40 text-left text-xs"
                  >
                    <span className="flex items-center gap-2 font-medium text-navy-900">
                      <Building2 className="w-3.5 h-3.5 text-muted-foreground" />
                      {a.job_title || "Role"} @ {a.company || "Company"}
                    </span>
                    <Badge variant={a.match_estimate >= 70 ? "green" : "amber"}>{a.match_estimate}% match</Badge>
                  </button>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}

