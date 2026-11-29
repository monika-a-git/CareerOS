import React from "react"
import { useNavigate } from "react-router-dom"
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from "recharts"
import { Target, RefreshCw, ArrowRight, Loader2, ShieldCheck, FolderGit2, UserCheck } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { SourceBadge } from "./SourceBadge"
import type { StoredSkillGap } from "@/services/careerDataService"

interface Props {
  targetCareer: string
  gaps: StoredSkillGap[]
  loading: boolean
  notice?: string
  onRefresh: () => void
  onTakeAssessment: () => void
}

const SOURCE_META = {
  assessment_verified: { label: "Assessment Verified", variant: "green" as const, Icon: ShieldCheck },
  project_evidenced: { label: "Project Evidenced", variant: "violet" as const, Icon: FolderGit2 },
  self_reported: { label: "Self-Reported", variant: "outline" as const, Icon: UserCheck },
}

const PRIORITY_VARIANT = {
  critical: "destructive" as const,
  high: "amber" as const,
  medium: "violet" as const,
  low: "green" as const,
}

export default function SkillGapTab({
  targetCareer,
  gaps,
  loading,
  notice,
  onRefresh,
  onTakeAssessment,
}: Props) {
  const navigate = useNavigate()
  const isDemo = gaps[0]?.is_demo ?? true

  const chartData = gaps.map((g) => ({
    skill: g.skill_name,
    Current: g.current_level,
    Required: g.required_level,
  }))

  const avgReadiness = gaps.length
    ? Math.round(
        (gaps.reduce((acc, g) => acc + Math.min(g.current_level, g.required_level), 0) /
          Math.max(1, gaps.reduce((acc, g) => acc + g.required_level, 0))) *
          100
      )
    : 0

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-base font-display font-bold text-navy-900">
              Skill-Gap Analysis · {targetCareer}
            </h3>
            <SourceBadge isDemo={isDemo} notice={notice} />
          </div>
          <p className="text-sm text-muted-foreground">
            Compares your verified, project-evidenced, and self-reported skills against target career benchmarks.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" onClick={onRefresh} disabled={loading}>
            {loading ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5 mr-1.5" />}
            Recalculate
          </Button>
          <Button
            size="sm"
            onClick={() => navigate(`/student/roadmap?career=${encodeURIComponent(targetCareer)}&generate=1`)}
          >
            Build Roadmap <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-primary">{avgReadiness}%</div>
            <div className="text-xs text-muted-foreground mt-0.5">Role Skill Readiness</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-destructive">
              {gaps.filter((g) => g.priority === "critical" || g.priority === "high").length}
            </div>
            <div className="text-xs text-muted-foreground mt-0.5">High / Critical Gaps</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-green-600">
              {gaps.filter((g) => g.source === "assessment_verified").length}
            </div>
            <div className="text-xs text-muted-foreground mt-0.5">Assessment-Verified Skills</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-navy-900">
              {gaps.filter((g) => g.source === "project_evidenced").length}
            </div>
            <div className="text-xs text-muted-foreground mt-0.5">Project-Evidenced Skills</div>
          </CardContent>
        </Card>
      </div>

      {/* Chart */}
      {gaps.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Current vs. Required Proficiency</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                <XAxis dataKey="skill" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="Current" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Required" fill="#cbd5e1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Detailed Gap List */}
      <div className="space-y-3">
        {gaps.map((gap) => {
          const src = SOURCE_META[gap.source]
          const SrcIcon = src.Icon
          return (
            <Card key={gap.id}>
              <CardContent className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="font-semibold text-sm text-navy-900">{gap.skill_name}</h4>
                    <Badge variant={PRIORITY_VARIANT[gap.priority]} className="capitalize text-[10px]">
                      {gap.priority} priority
                    </Badge>
                    <Badge variant={src.variant} className="gap-1 text-[10px]">
                      <SrcIcon className="w-2.5 h-2.5" /> {src.label}
                    </Badge>
                  </div>
                  <div className="text-xs font-medium text-muted-foreground">
                    Current: <strong className="text-navy-900">{gap.current_level}%</strong> · Required:{" "}
                    <strong className="text-navy-900">{gap.required_level}%</strong> · Gap:{" "}
                    <strong className="text-primary">{gap.gap_score}%</strong>
                  </div>
                </div>

                <div className="space-y-1">
                  <Progress value={(gap.current_level / Math.max(1, gap.required_level)) * 100} className="h-2" />
                </div>

                <div className="flex items-center justify-between gap-3 flex-wrap pt-1">
                  <p className="text-xs text-muted-foreground">
                    <strong className="text-navy-800">Action:</strong> {gap.learning_action}
                  </p>
                  {gap.source === "self_reported" && (
                    <Button size="sm" variant="ghost" className="h-7 text-xs text-primary" onClick={onTakeAssessment}>
                      <Target className="w-3 h-3 mr-1" /> Verify via Assessment
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}

