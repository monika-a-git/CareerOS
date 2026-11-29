import React, { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import {
  ArrowRight, Compass, Map, Users, FlaskConical, Briefcase,
  TrendingUp, CheckCircle2, Zap
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import StudentShell from "@/components/layouts/StudentShell"
import { useAuth } from "@/contexts/AuthContext"
import {
  getActiveRoadmap,
  getAssessments,
  loadStudentContext,
  type StoredRoadmap,
} from "@/services/careerDataService"
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from "recharts"

const DEFAULT_RADAR_DATA = [
  { subject: "Python", A: 80 }, { subject: "SQL", A: 65 }, { subject: "ML", A: 55 },
  { subject: "Statistics", A: 60 }, { subject: "Data Viz", A: 70 }, { subject: "Communication", A: 75 },
]

const PROGRESS_DATA = [
  { month: "Aug", skills: 8, tasks: 12 },
  { month: "Sep", skills: 10, tasks: 18 },
  { month: "Oct", skills: 12, tasks: 22 },
  { month: "Nov", skills: 14, tasks: 28 },
]

const OPPORTUNITIES = [
  { title: "Data Science Intern", company: "Flipkart", type: "Internship", match: "92%", location: "Bangalore" },
  { title: "ML Research Intern", company: "Adobe", type: "Internship", match: "88%", location: "Noida" },
  { title: "Analytics Engineer", company: "Zomato", type: "Full-time", match: "85%", location: "Gurgaon" },
]

export default function StudentDashboard() {
  const { user, profile } = useAuth()
  const userId = user?.id ?? "demo-student-001"
  const firstName = profile?.full_name?.split(" ")[0] ?? "there"

  const [targetCareer, setTargetCareer] = useState("AI/ML Engineer")
  const [skillCount, setSkillCount] = useState(4)
  const [roadmap, setRoadmap] = useState<StoredRoadmap | null>(null)
  const [latestScore, setLatestScore] = useState<number | null>(null)
  const [radarData, setRadarData] = useState(DEFAULT_RADAR_DATA)

  useEffect(() => {
    let mounted = true
    async function load() {
      const [ctx, rm, assess] = await Promise.all([
        loadStudentContext(userId, profile?.full_name ?? "Student"),
        getActiveRoadmap(userId),
        getAssessments(userId),
      ])
      if (!mounted) return
      if (ctx.targetCareer) setTargetCareer(ctx.targetCareer)
      setSkillCount(ctx.skills.length)
      if (ctx.skills.length >= 3) {
        setRadarData(
          ctx.skills.slice(0, 6).map((s) => ({
            subject: s.name,
            A: s.level <= 5 ? s.level * 18 : s.level,
          }))
        )
      }
      setRoadmap(rm)
      const completedAssess = assess.find((a) => a.status === "completed")
      if (completedAssess?.result) setLatestScore(completedAssess.result.overall_score)
    }
    load()
    return () => {
      mounted = false
    }
  }, [userId, profile?.full_name])

  const allTasks = roadmap?.phases.flatMap((p) => p.weeks.flatMap((w) => w.tasks)) ?? []
  const doneTasks = allTasks.filter((t) => t.status === "completed").length
  const roadmapPct = allTasks.length ? Math.round((doneTasks / allTasks.length) * 100) : 0
  const readiness = roadmap?.readiness_estimate ?? latestScore ?? 72
  const previewTasks = roadmap?.phases[0]?.weeks[0]?.tasks.slice(0, 5) ?? []

  const QUICK_STATS = [
    { label: "Career Readiness", value: `${readiness}%`, delta: latestScore ? `Latest quiz: ${latestScore}%` : "Baseline estimate", icon: TrendingUp, color: "text-violet-600", bg: "bg-violet-50" },
    { label: "Tracked Skills", value: String(skillCount), delta: "Self + Verified", icon: Zap, color: "text-blue-600", bg: "bg-blue-50" },
    { label: "Roadmap Progress", value: `${roadmapPct}%`, delta: allTasks.length ? `${doneTasks}/${allTasks.length} tasks` : "Ready to generate", icon: Map, color: "text-green-600", bg: "bg-green-50" },
    { label: "Mentor Sessions", value: "3", delta: "Next: Tomorrow", icon: Users, color: "text-amber-600", bg: "bg-amber-50" },
  ]

  return (
    <StudentShell title="Overview">
      <div className="p-4 md:p-6 space-y-6 max-w-6xl mx-auto">
        {/* Welcome */}
        <div className="flex items-start justify-between flex-wrap gap-3">
          <div>
            <h2 className="text-xl font-display font-bold text-navy-900">Good morning, {firstName} 👋</h2>
            <p className="text-sm text-muted-foreground mt-0.5">Here's your career snapshot for today</p>
          </div>
          <Link to="/student/career-intelligence">
            <Badge variant="violet" className="gap-1.5 cursor-pointer hover:bg-violet-200 transition-colors">
              <Compass className="w-3 h-3" /> {targetCareer} Track
            </Badge>
          </Link>
        </div>

        {/* Quick stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {QUICK_STATS.map((stat) => {
            const Icon = stat.icon
            return (
              <Card key={stat.label} className="hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                  <div className={`w-8 h-8 rounded-lg ${stat.bg} flex items-center justify-center mb-3`}>
                    <Icon className={`w-4 h-4 ${stat.color}`} />
                  </div>
                  <div className={`text-2xl font-bold ${stat.color}`}>{stat.value}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">{stat.label}</div>
                  <div className="text-xs text-green-600 mt-1 font-medium">{stat.delta}</div>
                </CardContent>
              </Card>
            )
          })}
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* This week's roadmap */}
          <div className="lg:col-span-2 space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-semibold">
                    {roadmap ? `Active Roadmap: ${roadmap.phases[0]?.weeks[0]?.theme ?? "Week 1"}` : "Your AI Career Roadmap"}
                  </CardTitle>
                  <Button variant="ghost" size="sm" asChild className="text-xs h-7">
                    <Link to="/student/roadmap">Open Roadmap <ArrowRight className="w-3 h-3 ml-1" /></Link>
                  </Button>
                </div>
                <Progress value={roadmapPct} className="h-1.5" />
                <p className="text-xs text-muted-foreground">
                  {allTasks.length ? `${doneTasks} of ${allTasks.length} roadmap tasks complete` : "Open My Roadmap to generate your personalized plan"}
                </p>
              </CardHeader>
              <CardContent className="space-y-2">
                {previewTasks.length > 0 ? (
                  previewTasks.map((t) => {
                    const done = t.status === "completed"
                    return (
                      <div key={t.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50 transition-colors">
                        <div className={`w-5 h-5 rounded-full flex-shrink-0 flex items-center justify-center ${done ? "bg-green-100" : "bg-muted"}`}>
                          {done && <CheckCircle2 className="w-3.5 h-3.5 text-green-600" />}
                        </div>
                        <span className={`text-sm flex-1 ${done ? "line-through text-muted-foreground" : "text-navy-800"}`}>
                          {t.title}
                        </span>
                        <Badge variant="secondary" className="text-[10px]">
                          {t.task_type}
                        </Badge>
                      </div>
                    )
                  })
                ) : (
                  <div className="py-4 text-center space-y-2">
                    <p className="text-xs text-muted-foreground">No active roadmap tasks yet.</p>
                    <Button size="sm" asChild>
                      <Link to="/student/roadmap?generate=1">Generate My Roadmap</Link>
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Progress chart */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold">Monthly Progress</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={160}>
                  <BarChart data={PROGRESS_DATA} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                    <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                    <Bar dataKey="tasks" name="Tasks" fill="#8b5cf6" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="skills" name="Skills" fill="#c4b5fd" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          {/* Right column */}
          <div className="space-y-4">
            {/* Skill radar */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold">Skill Profile</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={180}>
                  <RadarChart data={radarData}>
                    <PolarGrid />
                    <PolarAngleAxis dataKey="subject" tick={{ fontSize: 10 }} />
                    <Radar name="Skills" dataKey="A" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.15} />
                  </RadarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Quick links */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {[
                  { label: "Take skill assessment", href: "/student/career-intelligence?tab=assessment", icon: Compass, color: "text-violet-600" },
                  { label: "Analyze a job description", href: "/student/career-intelligence?tab=jd", icon: Briefcase, color: "text-blue-600" },
                  { label: "Find a mentor", href: "/student/mentors", icon: Users, color: "text-green-600" },
                  { label: "Add a project", href: "/student/proof-lab", icon: FlaskConical, color: "text-amber-600" },
                ].map(({ label, href, icon: Icon, color }) => (
                  <Link key={href} to={href}
                    className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted transition-colors group">
                    <Icon className={`w-4 h-4 ${color}`} />
                    <span className="text-sm text-navy-800 flex-1">{label}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-foreground transition-colors" />
                  </Link>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Top Opportunities */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold">Top Matched Opportunities</CardTitle>
              <Button variant="ghost" size="sm" asChild className="text-xs h-7">
                <Link to="/student/opportunities">View all <ArrowRight className="w-3 h-3 ml-1" /></Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid sm:grid-cols-3 gap-3">
              {OPPORTUNITIES.map((opp) => (
                <div key={opp.title} className="p-3 border border-border rounded-xl hover:border-primary/40 hover:shadow-sm transition-all">
                  <div className="flex items-start justify-between mb-2">
                    <div className="w-8 h-8 bg-muted rounded-lg flex items-center justify-center text-xs font-bold text-muted-foreground">
                      {opp.company[0]}
                    </div>
                    <Badge variant="green" className="text-[10px]">{opp.match} match</Badge>
                  </div>
                  <h4 className="text-sm font-semibold text-navy-900">{opp.title}</h4>
                  <p className="text-xs text-muted-foreground">{opp.company} · {opp.location}</p>
                  <Badge variant="outline" className="mt-2 text-[10px]">{opp.type}</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </StudentShell>
  )
}
