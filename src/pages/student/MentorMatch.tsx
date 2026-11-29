import React, { useEffect, useMemo, useState } from "react"
import { Link } from "react-router-dom"
import {
  Search,
  Star,
  Calendar,
  Clock,
  Sparkles,
  ExternalLink,
  SlidersHorizontal,
  CheckCircle2,
  XCircle,
  Video,
  MessageSquare,
  RotateCcw,
  Info,
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import StudentShell from "@/components/layouts/StudentShell"
import { SourceBadge } from "@/components/career-intelligence/SourceBadge"
import { BookingModal } from "@/components/mentormatch/BookingModal"
import { useAuth } from "@/contexts/AuthContext"
import { getInitials, cn } from "@/lib/utils"
import {
  getActiveRoadmap,
  getSkillGaps,
  loadStudentContext,
} from "@/services/careerDataService"
import {
  generateMentorMatches,
  type MentorMatchingInput,
  type StudentMatchingContext,
} from "@/services/aiService"
import type { MentorMatchRecommendation } from "@/services/aiSchemas"
import {
  fetchMentors,
  fetchStudentBookings,
  loadCachedAIMatches,
  MENTOR_TYPE_LABELS,
  saveAIMatches,
  submitMentorReview,
  updateBooking,
  type BookingItem,
  type BookingStatus,
  type MentorDirectoryItem,
  type MentorType,
} from "@/services/mentorService"

const DAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

const STATUS_BADGE_VARIANT: Record<BookingStatus, "amber" | "green" | "destructive" | "secondary" | "navy"> = {
  Pending: "amber",
  Accepted: "green",
  Declined: "destructive",
  Cancelled: "secondary",
  Completed: "navy",
}

export default function MentorMatch() {
  const { user, profile } = useAuth()
  const studentId = user?.id ?? "demo-student-001"
  const studentName = profile?.full_name ?? "Priya Sharma"

  const [activeTab, setActiveTab] = useState<"discover" | "bookings">("discover")
  const [mentors, setMentors] = useState<MentorDirectoryItem[]>([])
  const [bookings, setBookings] = useState<BookingItem[]>([])
  const [loading, setLoading] = useState(true)

  // Filters (always work independently of AI)
  const [search, setSearch] = useState("")
  const [domainFilter, setDomainFilter] = useState("all")
  const [typeFilter, setTypeFilter] = useState<"all" | MentorType>("all")
  const [expFilter, setExpFilter] = useState<"all" | "peer" | "mid" | "senior">("all")
  const [priceFilter, setPriceFilter] = useState<"all" | "free" | "paid">("all")
  const [availFilter, setAvailFilter] = useState<"all" | "open" | "weekdays" | "weekends">("all")
  const [topicFilter, setTopicFilter] = useState("all")
  const [skillFilter, setSkillFilter] = useState("all")
  const [sortBy, setSortBy] = useState<"ai" | "rating" | "experience" | "price_asc">("ai")
  const [showFilters, setShowFilters] = useState(true)

  // AI Matching state
  const [aiMatches, setAiMatches] = useState<Record<string, MentorMatchRecommendation>>({})
  const [aiIsDemo, setAiIsDemo] = useState(true)
  const [aiNotice, setAiNotice] = useState<string | undefined>()
  const [matchingLoading, setMatchingLoading] = useState(false)
  const [studentMatchingCtx, setStudentMatchingCtx] = useState<StudentMatchingContext | null>(null)
  const [expandedWhyId, setExpandedWhyId] = useState<string | null>(null)

  // Booking modal
  const [bookingMentor, setBookingMentor] = useState<MentorDirectoryItem | null>(null)
  const [bookingSuccess, setBookingSuccess] = useState<string | null>(null)

  // Bookings tab state
  const [bookingStatusFilter, setBookingStatusFilter] = useState<"all" | BookingStatus>("all")
  const [cancellingId, setCancellingId] = useState<string | null>(null)
  const [cancelReason, setCancelReason] = useState("")
  const [reviewingBookingId, setReviewingBookingId] = useState<string | null>(null)
  const [reviewRating, setReviewRating] = useState(5)
  const [reviewComment, setReviewComment] = useState("")
  const [reviewError, setReviewError] = useState<string | null>(null)

  async function loadAll() {
    setLoading(true)
    const [mentorList, bookingList, studentCtx, gaps, roadmap] = await Promise.all([
      fetchMentors(),
      fetchStudentBookings(studentId),
      loadStudentContext(studentId, studentName),
      getSkillGaps(studentId),
      getActiveRoadmap(studentId),
    ])

    setMentors(mentorList)
    setBookings(bookingList)

    // Determine active roadmap phase
    let activePhaseTitle: string | null = null
    let activePhaseSkills: string[] = []
    if (roadmap && roadmap.phases.length > 0) {
      const incompletePhase =
        roadmap.phases.find((ph) =>
          ph.weeks.some((w) => w.tasks.some((t) => t.status !== "completed" && t.status !== "skipped"))
        ) ?? roadmap.phases[0]
      activePhaseTitle = incompletePhase.title
      activePhaseSkills = incompletePhase.target_skills
    }

    const matchCtx: StudentMatchingContext = {
      targetCareer: studentCtx.targetCareer ?? null,
      skillGaps: gaps.filter((g) => g.gap_score > 10).map((g) => g.skill_name),
      roadmapPhaseTitle: activePhaseTitle,
      roadmapPhaseSkills: activePhaseSkills,
      interests: studentCtx.domains ?? [],
      weeklyHours: studentCtx.weeklyHours,
    }
    setStudentMatchingCtx(matchCtx)

    // Load cached AI matches or run initial match
    const cached = loadCachedAIMatches(studentId)
    if (cached && cached.matches.length > 0) {
      const map: Record<string, MentorMatchRecommendation> = {}
      for (const m of cached.matches) map[m.mentor_id] = m
      setAiMatches(map)
      setAiIsDemo(cached.isDemo)
    } else {
      await runAIMatching(mentorList, studentCtx, matchCtx)
    }

    setLoading(false)
  }

  async function runAIMatching(
    mentorList = mentors,
    studentCtxOverride?: Awaited<ReturnType<typeof loadStudentContext>>,
    matchCtxOverride?: StudentMatchingContext
  ) {
    if (mentorList.length === 0) return
    setMatchingLoading(true)
    try {
      const sCtx = studentCtxOverride ?? (await loadStudentContext(studentId, studentName))
      const mCtx = matchCtxOverride ??
        studentMatchingCtx ?? {
          targetCareer: sCtx.targetCareer ?? null,
          skillGaps: [],
          roadmapPhaseTitle: null,
          roadmapPhaseSkills: [],
          interests: sCtx.domains ?? [],
          weeklyHours: sCtx.weeklyHours,
        }

      const inputs: MentorMatchingInput[] = mentorList.map((m) => ({
        id: m.id,
        name: m.full_name,
        headline: m.headline,
        domain: m.industry,
        mentor_type: m.mentor_type,
        career_paths: m.career_paths,
        expertise: m.expertise,
        technologies: m.technologies,
        mentoring_topics: m.mentoring_topics,
        availability_days: m.availability.map((a) => a.day_of_week),
        has_availability: m.availability.length > 0,
        is_paid: m.is_paid,
      }))

      const res = await generateMentorMatches(sCtx, mCtx, inputs)
      const map: Record<string, MentorMatchRecommendation> = {}
      for (const r of res.data) map[r.mentor_id] = r
      setAiMatches(map)
      const isDemo = res.source === "demo"
      setAiIsDemo(isDemo)
      setAiNotice(res.notice)
      await saveAIMatches(studentId, res.data, isDemo)
    } finally {
      setMatchingLoading(false)
    }
  }

  useEffect(() => {
    loadAll()
  }, [studentId])

  // Dynamic filter options from catalog
  const allDomains = useMemo(
    () => Array.from(new Set(mentors.map((m) => m.industry).filter(Boolean))).sort(),
    [mentors]
  )
  const allTopics = useMemo(
    () => Array.from(new Set(mentors.flatMap((m) => m.mentoring_topics))).sort(),
    [mentors]
  )
  const allSkills = useMemo(
    () => Array.from(new Set(mentors.flatMap((m) => [...m.expertise, ...m.technologies]))).sort(),
    [mentors]
  )

  const filteredMentors = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = mentors.filter((m) => {
      if (q) {
        const haystack = [
          m.full_name,
          m.headline,
          m.current_role,
          m.company,
          m.industry,
          ...m.expertise,
          ...m.technologies,
          ...m.mentoring_topics,
          ...m.career_paths,
        ]
          .join(" ")
          .toLowerCase()
        if (!haystack.includes(q)) return false
      }
      if (domainFilter !== "all" && m.industry !== domainFilter) return false
      if (typeFilter !== "all" && m.mentor_type !== typeFilter) return false
      if (expFilter === "peer" && m.years_experience > 2) return false
      if (expFilter === "mid" && (m.years_experience < 3 || m.years_experience > 5)) return false
      if (expFilter === "senior" && m.years_experience <= 5) return false
      if (priceFilter === "free" && m.is_paid) return false
      if (priceFilter === "paid" && !m.is_paid) return false
      if (availFilter === "open" && m.availability.length === 0) return false
      if (
        availFilter === "weekdays" &&
        !m.availability.some((a) => a.day_of_week >= 1 && a.day_of_week <= 5)
      ) {
        return false
      }
      if (
        availFilter === "weekends" &&
        !m.availability.some((a) => a.day_of_week === 0 || a.day_of_week === 6)
      ) {
        return false
      }
      if (topicFilter !== "all" && !m.mentoring_topics.includes(topicFilter)) return false
      if (
        skillFilter !== "all" &&
        !m.expertise.includes(skillFilter) &&
        !m.technologies.includes(skillFilter)
      ) {
        return false
      }
      return true
    })

    return [...list].sort((a, b) => {
      if (sortBy === "ai") {
        const sa = aiMatches[a.id]?.match_score ?? 0
        const sb = aiMatches[b.id]?.match_score ?? 0
        return sb - sa
      }
      if (sortBy === "rating") {
        return (b.rating_avg ?? 0) - (a.rating_avg ?? 0)
      }
      if (sortBy === "experience") {
        return b.years_experience - a.years_experience
      }
      const pa = a.is_paid ? a.hourly_rate ?? 99999 : 0
      const pb = b.is_paid ? b.hourly_rate ?? 99999 : 0
      return pa - pb
    })
  }, [
    mentors,
    search,
    domainFilter,
    typeFilter,
    expFilter,
    priceFilter,
    availFilter,
    topicFilter,
    skillFilter,
    sortBy,
    aiMatches,
  ])

  function resetFilters() {
    setSearch("")
    setDomainFilter("all")
    setTypeFilter("all")
    setExpFilter("all")
    setPriceFilter("all")
    setAvailFilter("all")
    setTopicFilter("all")
    setSkillFilter("all")
  }

  async function handleCancelBooking(bookingId: string) {
    await updateBooking(bookingId, {
      status: "Cancelled",
      cancelled_by: "student",
      cancellation_reason: cancelReason.trim() || "Cancelled by student",
    })
    setCancellingId(null)
    setCancelReason("")
    const updated = await fetchStudentBookings(studentId)
    setBookings(updated)
  }

  async function handleSubmitReview(b: BookingItem) {
    setReviewError(null)
    if (reviewComment.trim().length < 5) {
      setReviewError("Please write a short comment (at least 5 characters).")
      return
    }
    const res = await submitMentorReview({
      mentor_id: b.mentor_id,
      student_id: studentId,
      student_name: studentName,
      booking_id: b.id,
      rating: reviewRating,
      comment: reviewComment.trim(),
      session_topic: b.session_type,
    })
    if (res.error) {
      setReviewError(res.error)
      return
    }
    setReviewingBookingId(null)
    setReviewComment("")
    setReviewRating(5)
    const refreshedMentors = await fetchMentors()
    setMentors(refreshedMentors)
  }

  const reviewedBookingIds = useMemo(() => {
    const ids = new Set<string>()
    for (const m of mentors) {
      for (const r of m.reviews) {
        if (r.booking_id) ids.add(r.booking_id)
      }
    }
    return ids
  }, [mentors])

  const filteredBookings = useMemo(() => {
    if (bookingStatusFilter === "all") return bookings
    return bookings.filter((b) => b.status === bookingStatusFilter)
  }, [bookings, bookingStatusFilter])

  const activeBookingsCount = bookings.filter((b) => b.status === "Pending" || b.status === "Accepted").length

  return (
    <StudentShell title="MentorMatch">
      <div className="p-4 md:p-6 space-y-6 max-w-6xl mx-auto">
        {/* Header + Tabs */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-display font-bold text-navy-900">MentorMatch</h2>
            <p className="text-sm text-muted-foreground">
              Connect with industry professionals, AI engineers, developers, designers, final-year students & experienced peers
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant={activeTab === "discover" ? "default" : "outline"}
              onClick={() => setActiveTab("discover")}
            >
              Discover Mentors
            </Button>
            <Button
              size="sm"
              variant={activeTab === "bookings" ? "default" : "outline"}
              onClick={() => setActiveTab("bookings")}
            >
              My Bookings
              {activeBookingsCount > 0 && (
                <Badge variant="secondary" className="ml-1.5 px-1.5 py-0 text-[10px]">
                  {activeBookingsCount}
                </Badge>
              )}
            </Button>
          </div>
        </div>

        {bookingSuccess && (
          <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-green-50 border border-green-200 text-xs text-green-900">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" />
              <span>{bookingSuccess}</span>
            </div>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => { setActiveTab("bookings"); setBookingSuccess(null) }}>
                View Bookings
              </Button>
              <button onClick={() => setBookingSuccess(null)} className="text-green-700 hover:text-green-900 text-xs">
                Dismiss
              </button>
            </div>
          </div>
        )}

        {activeTab === "discover" ? (
          <>
            {/* AI Matching Context Card (Complements Filters) */}
            <Card className="border-violet-200 bg-gradient-to-r from-violet-50/70 via-background to-background">
              <CardContent className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Sparkles className="w-4 h-4 text-violet-600" />
                    <span className="text-sm font-semibold text-navy-900">
                      Transparent AI Mentor Matching
                    </span>
                    <SourceBadge isDemo={aiIsDemo} notice={aiNotice} />
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-xs text-muted-foreground">
                    <span>Using:</span>
                    <Badge variant="outline" className="text-[11px]">
                      Target: {studentMatchingCtx?.targetCareer || "General Tech"}
                    </Badge>
                    {studentMatchingCtx?.roadmapPhaseTitle && (
                      <Badge variant="outline" className="text-[11px]">
                        Phase: {studentMatchingCtx.roadmapPhaseTitle}
                      </Badge>
                    )}
                    {studentMatchingCtx && studentMatchingCtx.skillGaps.length > 0 && (
                      <Badge variant="outline" className="text-[11px]">
                        Gaps: {studentMatchingCtx.skillGaps.slice(0, 3).join(", ")}
                      </Badge>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => runAIMatching()}
                    disabled={matchingLoading}
                  >
                    <Sparkles className="w-3.5 h-3.5 mr-1.5 text-violet-600" />
                    {matchingLoading ? "Matching…" : "Refresh AI Match"}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Search & Multi-Facet Filters */}
            <Card>
              <CardContent className="p-4 space-y-3">
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      placeholder="Search by name, skill, technology, company, or career path…"
                      className="pl-9"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      aria-label="Sort mentors"
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                      className="h-9 rounded-lg border border-input bg-background px-3 text-xs font-medium"
                    >
                      <option value="ai">Sort: AI Match</option>
                      <option value="rating">Sort: Highest Rating</option>
                      <option value="experience">Sort: Most Experienced</option>
                      <option value="price_asc">Sort: Price (Free first)</option>
                    </select>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setShowFilters((v) => !v)}
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5 mr-1.5" />
                      Filters
                    </Button>
                  </div>
                </div>

                {showFilters && (
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2.5 pt-2 border-t border-border">
                    <select
                      aria-label="Filter by domain"
                      value={domainFilter}
                      onChange={(e) => setDomainFilter(e.target.value)}
                      className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs"
                    >
                      <option value="all">All Domains</option>
                      {allDomains.map((d) => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>

                    <select
                      aria-label="Filter by mentor type"
                      value={typeFilter}
                      onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)}
                      className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs"
                    >
                      <option value="all">All Mentor Types</option>
                      {(Object.keys(MENTOR_TYPE_LABELS) as MentorType[]).map((t) => (
                        <option key={t} value={t}>{MENTOR_TYPE_LABELS[t]}</option>
                      ))}
                    </select>

                    <select
                      aria-label="Filter by skill"
                      value={skillFilter}
                      onChange={(e) => setSkillFilter(e.target.value)}
                      className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs"
                    >
                      <option value="all">All Skills & Tech</option>
                      {allSkills.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>

                    <select
                      aria-label="Filter by experience"
                      value={expFilter}
                      onChange={(e) => setExpFilter(e.target.value as typeof expFilter)}
                      className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs"
                    >
                      <option value="all">Any Experience</option>
                      <option value="peer">Peer / 0–2 yrs</option>
                      <option value="mid">Mid / 3–5 yrs</option>
                      <option value="senior">Senior / 5+ yrs</option>
                    </select>

                    <select
                      aria-label="Filter by pricing"
                      value={priceFilter}
                      onChange={(e) => setPriceFilter(e.target.value as typeof priceFilter)}
                      className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs"
                    >
                      <option value="all">Free & Paid</option>
                      <option value="free">Free Only</option>
                      <option value="paid">Paid Only</option>
                    </select>

                    <select
                      aria-label="Filter by availability"
                      value={availFilter}
                      onChange={(e) => setAvailFilter(e.target.value as typeof availFilter)}
                      className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs"
                    >
                      <option value="all">Any Availability</option>
                      <option value="open">Has Open Slots</option>
                      <option value="weekdays">Weekdays</option>
                      <option value="weekends">Weekends</option>
                    </select>

                    <div className="col-span-2 md:col-span-3 lg:col-span-6 flex items-center justify-between gap-2 flex-wrap pt-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs text-muted-foreground mr-1">Topics:</span>
                        <button
                          type="button"
                          onClick={() => setTopicFilter("all")}
                          className={cn(
                            "px-2.5 py-1 rounded-full text-[11px] border transition-colors",
                            topicFilter === "all"
                              ? "bg-navy-900 text-white border-navy-900"
                              : "bg-background border-border text-muted-foreground hover:border-navy-400"
                          )}
                        >
                          All
                        </button>
                        {allTopics.slice(0, 8).map((t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => setTopicFilter(topicFilter === t ? "all" : t)}
                            className={cn(
                              "px-2.5 py-1 rounded-full text-[11px] border transition-colors",
                              topicFilter === t
                                ? "bg-navy-900 text-white border-navy-900"
                                : "bg-background border-border text-muted-foreground hover:border-navy-400"
                            )}
                          >
                            {t}
                          </button>
                        ))}
                      </div>
                      <Button size="sm" variant="ghost" onClick={resetFilters} className="h-7 text-xs">
                        <RotateCcw className="w-3 h-3 mr-1" /> Reset
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Results count */}
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>
                Showing <strong className="text-navy-900">{filteredMentors.length}</strong> of {mentors.length} mentors
              </span>
            </div>

            {/* Mentor Grid */}
            {loading ? (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[1, 2, 3].map((i) => (
                  <Card key={i} className="animate-pulse h-72" />
                ))}
              </div>
            ) : filteredMentors.length === 0 ? (
              <Card>
                <CardContent className="p-12 text-center space-y-3">
                  <p className="text-sm font-medium text-navy-900">No mentors match your current filters</p>
                  <p className="text-xs text-muted-foreground">
                    Try clearing one or more filters to see more mentors and peers.
                  </p>
                  <Button size="sm" variant="outline" onClick={resetFilters}>
                    Reset All Filters
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredMentors.map((mentor) => {
                  const match = aiMatches[mentor.id]
                  const availDays = Array.from(new Set(mentor.availability.map((a) => DAY_SHORT[a.day_of_week])))
                  const isExpanded = expandedWhyId === mentor.id

                  return (
                    <Card
                      key={mentor.id}
                      className="flex flex-col hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
                    >
                      <CardContent className="p-5 flex-1 flex flex-col gap-3.5">
                        {/* Top: Photo, Name, Type, Match, Rating */}
                        <div className="flex items-start gap-3">
                          <Avatar className="w-12 h-12 shrink-0">
                            <AvatarImage src={mentor.avatar_url ?? ""} alt={mentor.full_name} />
                            <AvatarFallback className="bg-violet-100 text-violet-700 font-bold">
                              {getInitials(mentor.full_name)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-1.5 flex-wrap">
                              <Link
                                to={`/student/mentors/${mentor.id}`}
                                className="font-semibold text-navy-900 text-sm hover:text-primary hover:underline truncate"
                              >
                                {mentor.full_name}
                              </Link>
                              {match && (
                                <Badge variant="green" className="text-[10px] shrink-0">
                                  {match.match_score}% match
                                </Badge>
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground truncate">
                              {mentor.current_role} @ {mentor.company}
                            </p>
                            <div className="flex items-center gap-2 mt-1 flex-wrap">
                              <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                                {MENTOR_TYPE_LABELS[mentor.mentor_type]}
                              </Badge>
                              <div className="flex items-center gap-1 text-xs">
                                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                                {mentor.rating_avg !== null ? (
                                  <>
                                    <span className="font-medium">{mentor.rating_avg}</span>
                                    <span className="text-muted-foreground">({mentor.review_count})</span>
                                  </>
                                ) : (
                                  <span className="text-muted-foreground">New</span>
                                )}
                                <span className="text-muted-foreground">· {mentor.years_experience}y exp</span>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Headline */}
                        <p className="text-xs text-navy-800 leading-relaxed line-clamp-2">
                          {mentor.headline}
                        </p>

                        {/* Career paths */}
                        {mentor.career_paths.length > 0 && (
                          <div className="text-[11px] text-muted-foreground">
                            <span className="font-medium text-navy-800">Career paths:</span>{" "}
                            {mentor.career_paths.slice(0, 2).join(", ")}
                            {mentor.career_paths.length > 2 && ` +${mentor.career_paths.length - 2}`}
                          </div>
                        )}

                        {/* Expertise & Technologies */}
                        <div className="flex flex-wrap gap-1.5">
                          {[...mentor.expertise, ...mentor.technologies].slice(0, 4).map((skill) => (
                            <Badge key={skill} variant="secondary" className="text-[10px]">
                              {skill}
                            </Badge>
                          ))}
                          {mentor.expertise.length + mentor.technologies.length > 4 && (
                            <Badge variant="secondary" className="text-[10px]">
                              +{mentor.expertise.length + mentor.technologies.length - 4}
                            </Badge>
                          )}
                        </div>

                        {/* Availability summary */}
                        <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                          <Clock className="w-3.5 h-3.5 text-primary shrink-0" />
                          {availDays.length > 0 ? (
                            <span>Available: {availDays.join(", ")} · {mentor.session_duration}m</span>
                          ) : (
                            <span>Availability not set</span>
                          )}
                        </div>

                        {/* Transparent AI Match Explanation */}
                        {match && (
                          <div className="rounded-lg bg-violet-50/70 border border-violet-200/70 p-2.5 space-y-1.5">
                            <button
                              type="button"
                              onClick={() => setExpandedWhyId(isExpanded ? null : mentor.id)}
                              className="w-full flex items-center justify-between text-[11px] font-semibold text-violet-900"
                            >
                              <span className="flex items-center gap-1">
                                <Info className="w-3 h-3 text-violet-600" /> Why recommended
                              </span>
                              <span className="text-violet-600">{isExpanded ? "Hide" : "Details"}</span>
                            </button>
                            <p className={cn("text-[11px] text-violet-900/80 leading-relaxed", !isExpanded && "line-clamp-2")}>
                              {match.explanation}
                            </p>
                            {isExpanded && match.matched_factors.length > 0 && (
                              <div className="flex flex-wrap gap-1 pt-1">
                                {match.matched_factors.map((f, idx) => (
                                  <Badge key={idx} variant="violet" className="text-[10px]">
                                    {f.label}: {f.detail}
                                  </Badge>
                                ))}
                              </div>
                            )}
                          </div>
                        )}

                        {/* Footer: Pricing, Profile Link, Book */}
                        <div className="mt-auto pt-3 border-t border-border flex items-center justify-between gap-2">
                          <div>
                            {mentor.is_paid ? (
                              <span className="text-sm font-semibold text-navy-900">
                                ₹{mentor.hourly_rate?.toLocaleString()}/hr
                              </span>
                            ) : (
                              <span className="text-sm font-semibold text-green-600">Free</span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Button size="sm" variant="outline" asChild className="h-8 text-xs">
                              <Link to={`/student/mentors/${mentor.id}`}>
                                Profile <ExternalLink className="w-3 h-3 ml-1" />
                              </Link>
                            </Button>
                            <Button
                              size="sm"
                              className="h-8 text-xs"
                              onClick={() => setBookingMentor(mentor)}
                            >
                              <Calendar className="w-3.5 h-3.5 mr-1" /> Book
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            )}
          </>
        ) : (
          /* MY BOOKINGS & SESSIONS TAB */
          <div className="space-y-4">
            <div className="flex items-center gap-2 flex-wrap">
              {(["all", "Pending", "Accepted", "Completed", "Declined", "Cancelled"] as const).map((st) => (
                <Button
                  key={st}
                  size="sm"
                  variant={bookingStatusFilter === st ? "default" : "outline"}
                  onClick={() => setBookingStatusFilter(st)}
                  className="h-8 text-xs capitalize"
                >
                  {st === "all" ? `All (${bookings.length})` : `${st} (${bookings.filter((b) => b.status === st).length})`}
                </Button>
              ))}
            </div>

            {filteredBookings.length === 0 ? (
              <Card>
                <CardContent className="p-12 text-center space-y-3">
                  <p className="text-sm font-medium text-navy-900">No bookings in this category yet</p>
                  <p className="text-xs text-muted-foreground">
                    Browse mentors to request a 1:1 guidance, project review, or mock interview session.
                  </p>
                  <Button size="sm" onClick={() => setActiveTab("discover")}>
                    Discover Mentors
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {filteredBookings.map((b) => {
                  const canCancel = b.status === "Pending" || b.status === "Accepted"
                  const canReview = b.status === "Completed" && !reviewedBookingIds.has(b.id)
                  const alreadyReviewed = b.status === "Completed" && reviewedBookingIds.has(b.id)

                  return (
                    <Card key={b.id}>
                      <CardContent className="p-5 space-y-3">
                        <div className="flex items-start justify-between gap-3 flex-wrap">
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <Link
                                to={`/student/mentors/${b.mentor_id}`}
                                className="font-semibold text-sm text-navy-900 hover:underline"
                              >
                                {b.mentor_name}
                              </Link>
                              <Badge variant={STATUS_BADGE_VARIANT[b.status]}>{b.status}</Badge>
                              <Badge variant="outline" className="text-[11px]">{b.session_type}</Badge>
                              {b.is_paid ? (
                                <Badge variant="secondary" className="text-[11px]">₹{b.price_amount}</Badge>
                              ) : (
                                <Badge variant="green" className="text-[11px]">Free</Badge>
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground mt-0.5">
                              {b.mentor_company} · {b.session_date} · {b.start_time} – {b.end_time} ({b.duration_minutes} min)
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            {b.status === "Accepted" && b.meeting_link && (
                              <Button size="sm" variant="navy" asChild className="h-8 text-xs">
                                <a href={b.meeting_link} target="_blank" rel="noreferrer">
                                  <Video className="w-3.5 h-3.5 mr-1.5" /> Join Call
                                </a>
                              </Button>
                            )}
                            {canCancel && cancellingId !== b.id && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-8 text-xs text-destructive hover:text-destructive"
                                onClick={() => setCancellingId(b.id)}
                              >
                                <XCircle className="w-3.5 h-3.5 mr-1" /> Cancel
                              </Button>
                            )}
                            {canReview && reviewingBookingId !== b.id && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-8 text-xs"
                                onClick={() => setReviewingBookingId(b.id)}
                              >
                                <Star className="w-3.5 h-3.5 mr-1 text-amber-500" /> Leave Review
                              </Button>
                            )}
                            {alreadyReviewed && (
                              <Badge variant="green" className="text-[11px]">Reviewed</Badge>
                            )}
                          </div>
                        </div>

                        <div className="p-3 rounded-lg bg-muted/40 text-xs space-y-1">
                          <div className="font-medium text-navy-900">Your Objectives</div>
                          <p className="text-muted-foreground">{b.objectives}</p>
                        </div>

                        {b.mentor_notes && (
                          <div className="p-3 rounded-lg bg-blue-50/60 border border-blue-200/70 text-xs space-y-1">
                            <div className="font-medium text-navy-900 flex items-center gap-1.5">
                              <MessageSquare className="w-3.5 h-3.5 text-primary" /> Mentor Notes
                            </div>
                            <p className="text-navy-800">{b.mentor_notes}</p>
                          </div>
                        )}

                        {b.decline_reason && (
                          <div className="text-xs text-destructive">
                            <strong>Decline reason:</strong> {b.decline_reason}
                          </div>
                        )}

                        {b.cancellation_reason && (
                          <div className="text-xs text-muted-foreground">
                            <strong>Cancelled ({b.cancelled_by ?? "user"}):</strong> {b.cancellation_reason}
                          </div>
                        )}

                        {/* Cancel inline form */}
                        {cancellingId === b.id && (
                          <div className="p-3 rounded-lg border border-destructive/30 bg-destructive/5 space-y-2">
                            <Input
                              placeholder="Optional reason for cancellation…"
                              value={cancelReason}
                              onChange={(e) => setCancelReason(e.target.value)}
                              className="h-8 text-xs"
                            />
                            <div className="flex gap-2">
                              <Button size="sm" variant="destructive" className="h-7 text-xs" onClick={() => handleCancelBooking(b.id)}>
                                Confirm Cancellation
                              </Button>
                              <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => { setCancellingId(null); setCancelReason("") }}>
                                Keep Booking
                              </Button>
                            </div>
                          </div>
                        )}

                        {/* Review inline form */}
                        {reviewingBookingId === b.id && (
                          <div className="p-4 rounded-xl border border-border bg-muted/30 space-y-3">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-semibold text-navy-900">Rate your session with {b.mentor_name}</span>
                              <div className="flex items-center gap-1">
                                {[1, 2, 3, 4, 5].map((star) => (
                                  <button
                                    key={star}
                                    type="button"
                                    onClick={() => setReviewRating(star)}
                                    className="p-0.5"
                                    aria-label={`Rate ${star} stars`}
                                  >
                                    <Star
                                      className={cn(
                                        "w-4 h-4",
                                        star <= reviewRating ? "fill-amber-400 text-amber-400" : "text-muted-foreground"
                                      )}
                                    />
                                  </button>
                                ))}
                              </div>
                            </div>
                            <Textarea
                              rows={2}
                              placeholder="Share genuine feedback about what helped most…"
                              value={reviewComment}
                              onChange={(e) => setReviewComment(e.target.value)}
                              className="text-xs"
                            />
                            {reviewError && <p className="text-xs text-destructive">{reviewError}</p>}
                            <div className="flex gap-2">
                              <Button size="sm" className="h-7 text-xs" onClick={() => handleSubmitReview(b)}>
                                Submit Review
                              </Button>
                              <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => { setReviewingBookingId(null); setReviewError(null) }}>
                                Cancel
                              </Button>
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {bookingMentor && (
        <BookingModal
          mentor={bookingMentor}
          studentId={studentId}
          studentName={studentName}
          studentCollege="CareerOS Student"
          suggestedSessionType={aiMatches[bookingMentor.id]?.suggested_session_type}
          suggestedFocus={aiMatches[bookingMentor.id]?.suggested_focus}
          onClose={() => setBookingMentor(null)}
          onBooked={async (created) => {
            setBookingMentor(null)
            const updated = await fetchStudentBookings(studentId)
            setBookings(updated)
            setBookingSuccess(
              `Booking request submitted to ${created.mentor_name} for ${created.session_date} (${created.start_time}–${created.end_time}). Status: Pending.`
            )
          }}
        />
      )}
    </StudentShell>
  )
}
