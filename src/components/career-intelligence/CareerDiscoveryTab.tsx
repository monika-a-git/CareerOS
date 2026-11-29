import React, { useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  Compass, Sparkles, CheckCircle2, Target, ArrowRight, RefreshCw,
  Scale, TrendingUp, Briefcase, Loader2, Info
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { SourceBadge } from "./SourceBadge"
import type { StoredCareerRecommendation } from "@/services/careerDataService"
import { cn } from "@/lib/utils"

interface Props {
  recommendations: StoredCareerRecommendation[]
  loading: boolean
  notice?: string
  onRefresh: () => void
  onSelectTarget: (careerTitle: string) => void
  onStartAssessment: (careerTitle: string) => void
}

export default function CareerDiscoveryTab({
  recommendations,
  loading,
  notice,
  onRefresh,
  onSelectTarget,
  onStartAssessment,
}: Props) {
  const navigate = useNavigate()
  const [selectedId, setSelectedId] = useState<string | null>(recommendations[0]?.id ?? null)
  const [compareIds, setCompareIds] = useState<string[]>([])
  const [showCompare, setShowCompare] = useState(false)

  const selected = recommendations.find((r) => r.id === selectedId) ?? recommendations[0] ?? null
  const compared = recommendations.filter((r) => compareIds.includes(r.id))
  const isDemo = recommendations[0]?.is_demo ?? true

  function toggleCompare(id: string) {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 3 ? [...prev, id] : prev
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <SourceBadge isDemo={isDemo} notice={notice} />
          <p className="text-sm text-muted-foreground">
            Explainable career matches computed from your education, skills, projects, and goals.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {compareIds.length >= 2 && (
            <Button size="sm" variant={showCompare ? "default" : "outline"} onClick={() => setShowCompare(!showCompare)}>
              <Scale className="w-3.5 h-3.5 mr-1.5" /> Compare ({compareIds.length})
            </Button>
          )}
          <Button size="sm" variant="outline" onClick={onRefresh} disabled={loading}>
            {loading ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5 mr-1.5" />}
            Refresh Matches
          </Button>
        </div>
      </div>

      {/* Comparison Matrix */}
      {showCompare && compared.length >= 2 && (
        <Card className="border-primary/30 bg-violet-50/30">
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-semibold">Side-by-Side Career Comparison</CardTitle>
            <Button size="sm" variant="ghost" onClick={() => setShowCompare(false)} className="h-7 text-xs">
              Close
            </Button>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-border">
                  <th className="py-2 pr-4 font-semibold text-muted-foreground">Dimension</th>
                  {compared.map((c) => (
                    <th key={c.id} className="py-2 px-3 font-semibold text-navy-900 min-w-[180px]">
                      {c.career_title}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                <tr>
                  <td className="py-2.5 pr-4 font-medium text-muted-foreground">Compatibility</td>
                  {compared.map((c) => (
                    <td key={c.id} className="py-2.5 px-3 font-bold text-primary">{c.compatibility_score}%</td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-medium text-muted-foreground">Existing Skills</td>
                  {compared.map((c) => (
                    <td key={c.id} className="py-2.5 px-3">{c.existing_skills.join(", ") || "—"}</td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-medium text-muted-foreground">Missing Skills</td>
                  {compared.map((c) => (
                    <td key={c.id} className="py-2.5 px-3 text-amber-700">{c.missing_skills.join(", ") || "None"}</td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-medium text-muted-foreground">Entry-level Roles</td>
                  {compared.map((c) => (
                    <td key={c.id} className="py-2.5 px-3">{c.entry_level_roles.join(", ")}</td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-medium text-muted-foreground">Growth Path</td>
                  {compared.map((c) => (
                    <td key={c.id} className="py-2.5 px-3 text-muted-foreground">{c.growth_opportunities}</td>
                  ))}
                </tr>
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Career Cards List */}
        <div className="lg:col-span-5 space-y-3">
          {recommendations.map((rec) => {
            const isSelected = selected?.id === rec.id
            const inCompare = compareIds.includes(rec.id)
            return (
              <div
                key={rec.id}
                onClick={() => setSelectedId(rec.id)}
                className={cn(
                  "cursor-pointer p-4 rounded-xl border-2 transition-all bg-card",
                  isSelected ? "border-primary shadow-sm bg-primary/[0.02]" : "border-border hover:border-primary/40"
                )}
              >
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold text-sm text-navy-900">{rec.career_title}</h3>
                      {rec.is_target && (
                        <Badge variant="violet" className="text-[10px] gap-1">
                          <Target className="w-2.5 h-2.5" /> Target Career
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-2">{rec.description}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-xl font-bold text-primary">{rec.compatibility_score}%</span>
                    <div className="text-[10px] text-muted-foreground">match</div>
                  </div>
                </div>
                <Progress value={rec.compatibility_score} className="h-1.5 mb-3" />
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1">
                    {rec.required_skills.slice(0, 3).map((s) => (
                      <Badge key={s} variant="secondary" className="text-[10px]">{s}</Badge>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      toggleCompare(rec.id)
                    }}
                    className={cn(
                      "text-[11px] px-2 py-0.5 rounded border transition-colors shrink-0",
                      inCompare ? "bg-navy-900 text-white border-navy-900" : "border-border text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {inCompare ? "Comparing ✓" : "+ Compare"}
                  </button>
                </div>
              </div>
            )
          })}
        </div>

        {/* Detailed Career Explorer */}
        <div className="lg:col-span-7">
          {selected ? (
            <Card className="sticky top-4">
              <CardHeader className="pb-4 border-b border-border/60">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <CardTitle className="text-lg">{selected.career_title}</CardTitle>
                      {selected.is_target && <Badge variant="violet">Active Target</Badge>}
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">{selected.description}</p>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-primary">{selected.compatibility_score}%</div>
                    <div className="text-xs text-muted-foreground">Compatibility</div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-6 space-y-5">
                {/* Explainability */}
                <div className="p-3.5 rounded-xl bg-violet-50/70 border border-violet-100 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-violet-800">
                    <Info className="w-3.5 h-3.5" /> Why this matches your profile
                  </div>
                  <p className="text-xs text-navy-800 leading-relaxed">{selected.explanation}</p>
                </div>

                {/* Skills breakdown */}
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                      Existing Skills ({selected.existing_skills.length})
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {selected.existing_skills.length ? (
                        selected.existing_skills.map((s) => (
                          <Badge key={s} variant="green" className="text-xs">{s}</Badge>
                        ))
                      ) : (
                        <span className="text-xs text-muted-foreground">No direct matches yet</span>
                      )}
                    </div>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                      Skills to Build ({selected.missing_skills.length})
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {selected.missing_skills.length ? (
                        selected.missing_skills.map((s) => (
                          <Badge key={s} variant="amber" className="text-xs">{s}</Badge>
                        ))
                      ) : (
                        <span className="text-xs text-green-600 font-medium">All core skills covered!</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Responsibilities */}
                <div>
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                    Core Responsibilities
                  </p>
                  <ul className="space-y-1.5">
                    {selected.responsibilities.map((resp, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-xs text-navy-800">
                        <CheckCircle2 className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
                        {resp}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Growth & Entry roles */}
                <div className="grid sm:grid-cols-2 gap-4 pt-1">
                  <div className="p-3 bg-muted/40 rounded-lg space-y-1">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-navy-900">
                      <TrendingUp className="w-3.5 h-3.5 text-primary" /> Growth Opportunities
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">{selected.growth_opportunities}</p>
                  </div>
                  <div className="p-3 bg-muted/40 rounded-lg space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-navy-900">
                      <Briefcase className="w-3.5 h-3.5 text-primary" /> Entry-Level Roles
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {selected.entry_level_roles.map((r) => (
                        <Badge key={r} variant="outline" className="text-[10px]">{r}</Badge>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap gap-2.5 pt-2 border-t border-border">
                  {!selected.is_target && (
                    <Button size="sm" variant="outline" onClick={() => onSelectTarget(selected.career_title)}>
                      <Target className="w-3.5 h-3.5 mr-1.5" /> Set as Target Career
                    </Button>
                  )}
                  <Button size="sm" variant="navy" onClick={() => onStartAssessment(selected.career_title)}>
                    <Sparkles className="w-3.5 h-3.5 mr-1.5" /> Take Skill Assessment
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => {
                      onSelectTarget(selected.career_title)
                      navigate(`/student/roadmap?career=${encodeURIComponent(selected.career_title)}&generate=1`)
                    }}
                  >
                    Generate Roadmap <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="h-64 flex items-center justify-center">
              <div className="text-center space-y-2">
                <Compass className="w-8 h-8 text-muted-foreground/40 mx-auto" />
                <p className="text-sm text-muted-foreground">Select a career recommendation to explore details</p>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}

