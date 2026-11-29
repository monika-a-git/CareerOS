import React, { useEffect, useMemo, useState } from "react"
import { Link } from "react-router-dom"
import {
  Users,
  CalendarClock,
  Star,
  TrendingUp,
  ArrowRight,
  Clock,
  MessageCircle,
  CheckCircle2,
  Check,
  X,
  UserCheck,
  AlertCircle,
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Progress } from "@/components/ui/progress"
import MentorShell from "@/components/layouts/MentorShell"
import { useAuth } from "@/contexts/AuthContext"
import { getInitials } from "@/lib/utils"
import {
  calculateMentorProfileCompletion,
  fetchMentorBookings,
  fetchMentorById,
  fetchPermittedStudentsForMentor,
  updateBooking,
  type BookingItem,
  type MentorDirectoryItem,
} from "@/services/mentorService"
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts"

export default function MentorDashboard() {
  const { user, profile } = useAuth()
  const mentorId = user?.id ?? "demo-mentor-001"
  const firstName = profile?.full_name?.split(" ")[0] ?? "there"

  const [mentor, setMentor] = useState<MentorDirectoryItem | null>(null)
  const [bookings, setBookings] = useState<BookingItem[]>([])
  const [studentsCount, setStudentsCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [actionError, setActionError] = useState<string | null>(null)

  async function loadDashboard() {
    setLoading(true)
    const [m, bList, sList] = await Promise.all([
      fetchMentorById(mentorId),
      fetchMentorBookings(mentorId),
      fetchPermittedStudentsForMentor(mentorId),
    ])
    setMentor(m)
    setBookings(bList)
    setStudentsCount(sList.length)
    setLoading(false)
  }

  useEffect(() => {
    loadDashboard()
  }, [mentorId])

  const pendingRequests = useMemo(
    () => bookings.filter((b) => b.status === "Pending"),
    [bookings]
  )
  const upcomingSessions = useMemo(
    () => bookings.filter((b) => b.status === "Accepted"),
    [bookings]
  )
  const completedSessions = useMemo(
    () => bookings.filter((b) => b.status === "Completed"),
    [bookings]
  )

  const completion = useMemo(() => {
    if (!mentor) return { percent: 0, missing: [] as string[] }
    return calculateMentorProfileCompletion(mentor)
  }, [mentor])

  const activityChartData = useMemo(() => {
    return [
      { status: "Pending", count: pendingRequests.length },
      { status: "Upcoming", count: upcomingSessions.length },
      { status: "Completed", count: completedSessions.length },
      {
        status: "Declined/Canc.",
        count: bookings.filter((b) => b.status === "Declined" || b.status === "Cancelled").length,
      },
    ]
  }, [bookings, pendingRequests.length, upcomingSessions.length, completedSessions.length])

  async function handleQuickDecision(bookingId: string, decision: "Accepted" | "Declined") {
    setActionError(null)
    const res = await updateBooking(bookingId, {
      status: decision,
      decline_reason: decision === "Declined" ? "Unavailable at this time" : null,
    })
    if (res.error) {
      setActionError(res.error)
      return
    }
    await loadDashboard()
  }

  const stats = [
    {
      label: "Pending Requests",
      value: String(pendingRequests.length),
      delta: pendingRequests.length > 0 ? "Needs review" : "All caught up",
      icon: MessageCircle,
      color: "text-violet-600 bg-violet-50",
    },
    {
      label: "Upcoming Sessions",
      value: String(upcomingSessions.length),
      delta: `${completedSessions.length} completed`,
      icon: CalendarClock,
      color: "text-blue-600 bg-blue-50",
    },
    {
      label: "Students Supported",
      value: String(studentsCount),
      delta: "Active & past mentees",
      icon: Users,
      color: "text-green-600 bg-green-50",
    },
    {
      label: "Avg. Rating",
      value: mentor?.rating_avg !== null && mentor?.rating_avg !== undefined ? String(mentor.rating_avg) : "New",
      delta: `${mentor?.review_count ?? 0} genuine review${mentor?.review_count === 1 ? "" : "s"}`,
      icon: Star,
      color: "text-amber-600 bg-amber-50",
    },
  ]

  return (
    <MentorShell title="Overview">
      <div className="p-4 md:p-6 space-y-6 max-w-5xl mx-auto">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h2 className="text-xl font-display font-bold text-navy-900">
              Welcome back, {firstName}
            </h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              Your mentoring overview, pending requests, upcoming sessions, and student activity
            </p>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" asChild>
              <Link to="/mentor/availability">Manage Availability</Link>
            </Button>
            <Button size="sm" variant="navy" asChild>
              <Link to="/mentor/requests">Review Requests ({pendingRequests.length})</Link>
            </Button>
          </div>
        </div>

        {actionError && (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-destructive/10 border border-destructive/30 text-xs text-destructive">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{actionError}</span>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((s) => {
            const Icon = s.icon
            return (
              <Card key={s.label}>
                <CardContent className="p-4">
                  <div className={`w-8 h-8 rounded-lg ${s.color} flex items-center justify-center mb-3`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="text-2xl font-bold text-navy-900">{loading ? "—" : s.value}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">{s.label}</div>
                  <div className="text-xs text-muted-foreground mt-1 font-medium">{s.delta}</div>
                </CardContent>
              </Card>
            )
          })}
        </div>

        {/* Profile Completion Banner */}
        <Card>
          <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex-1 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-navy-900 flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4 text-primary" /> Profile Completion
                </span>
                <span className="font-bold text-navy-900">{completion.percent}%</span>
              </div>
              <Progress value={completion.percent} className="h-2 [&>div]:bg-navy-900" />
              {completion.missing.length > 0 && (
                <p className="text-xs text-muted-foreground">
                  Missing: {completion.missing.join(", ")}
                </p>
              )}
            </div>
            <Button size="sm" variant="outline" asChild className="shrink-0">
              <Link to="/mentor/profile">Update Profile</Link>
            </Button>
          </CardContent>
        </Card>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            {/* Session Breakdown Activity */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-primary" /> Mentoring Activity Breakdown
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={170}>
                  <BarChart data={activityChartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                    <XAxis dataKey="status" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                    <Bar dataKey="count" name="Sessions" fill="#1e3a5f" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Pending Requests */}
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-semibold">Pending Requests</CardTitle>
                  <Button variant="ghost" size="sm" asChild className="h-7 text-xs">
                    <Link to="/mentor/requests">
                      View all <ArrowRight className="w-3 h-3 ml-1" />
                    </Link>
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {pendingRequests.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-3">
                    No pending requests right now.
                  </p>
                ) : (
                  pendingRequests.slice(0, 4).map((r) => (
                    <div
                      key={r.id}
                      className="flex items-center gap-3 p-2.5 rounded-lg border border-border/60 hover:bg-muted/40 transition-colors"
                    >
                      <Avatar className="w-8 h-8 shrink-0">
                        <AvatarFallback className="bg-violet-100 text-violet-700 text-xs font-bold">
                          {getInitials(r.student_name)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-navy-900 truncate">{r.student_name}</p>
                        <p className="text-xs text-muted-foreground truncate">
                          {r.session_type} · {r.session_date} ({r.start_time}–{r.end_time})
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Button
                          size="sm"
                          className="h-7 text-xs"
                          onClick={() => handleQuickDecision(r.id, "Accepted")}
                        >
                          <Check className="w-3 h-3 mr-1" /> Accept
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 text-xs"
                          onClick={() => handleQuickDecision(r.id, "Declined")}
                        >
                          <X className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          {/* Upcoming & Completed Sessions */}
          <div className="space-y-4">
            <Card>
              <CardHeader className="pb-3 flex flex-row items-center justify-between">
                <CardTitle className="text-sm font-semibold">Upcoming Sessions</CardTitle>
                <Button variant="ghost" size="sm" asChild className="h-7 text-xs">
                  <Link to="/mentor/sessions">Manage</Link>
                </Button>
              </CardHeader>
              <CardContent className="space-y-3">
                {upcomingSessions.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No upcoming accepted sessions.</p>
                ) : (
                  upcomingSessions.slice(0, 3).map((s) => (
                    <div key={s.id} className="p-3 border border-border rounded-xl space-y-2">
                      <div className="flex items-center gap-2">
                        <Avatar className="w-7 h-7">
                          <AvatarFallback className="text-xs bg-navy-100 text-navy-700 font-bold">
                            {getInitials(s.student_name)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-navy-900 truncate">{s.student_name}</p>
                          <p className="text-[10px] text-muted-foreground truncate">{s.session_type}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <CalendarClock className="w-3 h-3" /> {s.session_date} · {s.start_time}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Clock className="w-3 h-3" /> {s.duration_minutes} min
                      </div>
                      <Button size="sm" variant="outline" asChild className="w-full h-7 text-xs">
                        <Link to="/mentor/sessions">Open Session</Link>
                      </Button>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-green-600" /> Recently Completed
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {completedSessions.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No completed sessions yet.</p>
                ) : (
                  completedSessions.slice(0, 3).map((c) => (
                    <div key={c.id} className="flex items-center justify-between text-xs p-2 rounded-lg bg-muted/40">
                      <div className="min-w-0">
                        <div className="font-medium text-navy-900 truncate">{c.student_name}</div>
                        <div className="text-[11px] text-muted-foreground truncate">{c.session_type}</div>
                      </div>
                      <Badge variant="green" className="text-[10px] shrink-0">{c.session_date}</Badge>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </MentorShell>
  )
}
