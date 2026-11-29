import React from "react"
import { BarChart3, TrendingUp, Award, Target } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import StudentShell from "@/components/layouts/StudentShell"
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, BarChart, Bar, Legend
} from "recharts"

const PROGRESS_DATA = [
  { month: "Jul", readiness: 45, tasks: 8, skills: 6 },
  { month: "Aug", readiness: 52, tasks: 14, skills: 8 },
  { month: "Sep", readiness: 58, tasks: 20, skills: 10 },
  { month: "Oct", readiness: 65, tasks: 24, skills: 12 },
  { month: "Nov", readiness: 72, tasks: 30, skills: 14 },
]

const SKILL_RADAR = [
  { subject: "Python", A: 80 }, { subject: "SQL", A: 65 }, { subject: "ML", A: 55 },
  { subject: "Statistics", A: 60 }, { subject: "Data Viz", A: 70 }, { subject: "Communication", A: 75 },
]

const SKILL_BARS = [
  { skill: "Python", level: 80 }, { skill: "Pandas", level: 75 }, { skill: "SQL", level: 65 },
  { skill: "Data Viz", level: 70 }, { skill: "NumPy", level: 72 }, { skill: "Git", level: 68 },
]

const STREAKS = [
  { label: "Current streak", value: "7 days", icon: "🔥" },
  { label: "Longest streak", value: "21 days", icon: "⚡" },
  { label: "Total study time", value: "142h", icon: "⏱️" },
  { label: "Tasks completed", value: "30", icon: "✅" },
]

export default function ProgressPage() {
  return (
    <StudentShell title="Progress">
      <div className="p-4 md:p-6 space-y-6 max-w-5xl mx-auto">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <BarChart3 className="w-5 h-5 text-cyan-600" />
            <h2 className="text-lg font-display font-bold text-navy-900">Career Progress</h2>
          </div>
          <p className="text-sm text-muted-foreground">Track your skill growth, learning activity, and career readiness</p>
        </div>

        {/* Streak cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {STREAKS.map(s => (
            <Card key={s.label}>
              <CardContent className="p-4 text-center">
                <div className="text-2xl mb-1">{s.icon}</div>
                <div className="text-lg font-bold text-navy-900">{s.value}</div>
                <div className="text-xs text-muted-foreground">{s.label}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Readiness trend */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-primary" /> Career Readiness Trend
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={PROGRESS_DATA} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="readinessGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.15} />
                      <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} domain={[0, 100]} />
                  <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                  <Area type="monotone" dataKey="readiness" name="Readiness %" stroke="#8b5cf6" fill="url(#readinessGrad)" strokeWidth={2} dot={{ r: 3 }} />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Skill radar */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Target className="w-4 h-4 text-primary" /> Skill Profile Radar
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={200}>
                <RadarChart data={SKILL_RADAR}>
                  <PolarGrid />
                  <PolarAngleAxis dataKey="subject" tick={{ fontSize: 10 }} />
                  <Radar dataKey="A" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.15} />
                </RadarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Activity bar chart */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Monthly Activity</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={PROGRESS_DATA} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                  <Legend iconSize={8} wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="tasks" name="Tasks Done" fill="#8b5cf6" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="skills" name="Skills Added" fill="#c4b5fd" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Skill bars */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Award className="w-4 h-4 text-primary" /> Top Skills
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {SKILL_BARS.map(s => (
                <div key={s.skill}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-medium text-navy-800">{s.skill}</span>
                    <span className="text-muted-foreground">{s.level}%</span>
                  </div>
                  <Progress value={s.level} className="h-1.5" />
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </StudentShell>
  )
}

