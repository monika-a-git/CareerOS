import React, { useEffect, useState } from "react"
import { Link, useParams } from "react-router-dom"
import {
  ArrowLeft,
  Briefcase,
  Calendar,
  Clock,
  Code2,
  ExternalLink,
  Globe,
  GraduationCap,
  Languages,
  Link2,
  Star,
  CheckCircle2,
  Users,
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import StudentShell from "@/components/layouts/StudentShell"
import { BookingModal } from "@/components/mentormatch/BookingModal"
import { useAuth } from "@/contexts/AuthContext"
import { getInitials } from "@/lib/utils"
import {
  fetchMentorById,
  MENTOR_TYPE_LABELS,
  type MentorDirectoryItem,
} from "@/services/mentorService"

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]

export default function MentorProfileView() {
  const { mentorId } = useParams<{ mentorId: string }>()
  const { user, profile } = useAuth()
  const studentId = user?.id ?? "demo-student-001"
  const studentName = profile?.full_name ?? "Priya Sharma"

  const [mentor, setMentor] = useState<MentorDirectoryItem | null>(null)
  const [loading, setLoading] = useState(true)
  const [showBooking, setShowBooking] = useState(false)
  const [bookedNotice, setBookedNotice] = useState<string | null>(null)

  useEffect(() => {
    if (!mentorId) return
    setLoading(true)
    fetchMentorById(mentorId)
      .then((m) => setMentor(m))
      .finally(() => setLoading(false))
  }, [mentorId])

  if (loading) {
    return (
      <StudentShell title="Mentor Profile">
        <div className="p-6 max-w-4xl mx-auto">
          <div className="h-48 rounded-2xl bg-muted animate-pulse" />
        </div>
      </StudentShell>
    )
  }

  if (!mentor) {
    return (
      <StudentShell title="Mentor Profile">
        <div className="p-6 max-w-4xl mx-auto text-center space-y-4">
          <p className="text-sm font-medium text-navy-900">Mentor profile not found.</p>
          <Button variant="outline" asChild>
            <Link to="/student/mentors">
              <ArrowLeft className="w-4 h-4 mr-1.5" /> Back to MentorMatch
            </Link>
          </Button>
        </div>
      </StudentShell>
    )
  }

  return (
    <StudentShell title={mentor.full_name}>
      <div className="p-4 md:p-6 space-y-6 max-w-4xl mx-auto">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <Button variant="ghost" size="sm" asChild className="-ml-2">
            <Link to="/student/mentors">
              <ArrowLeft className="w-4 h-4 mr-1.5" /> Back to MentorMatch
            </Link>
          </Button>
          <Button size="sm" onClick={() => setShowBooking(true)}>
            <Calendar className="w-4 h-4 mr-1.5" /> Book Session
          </Button>
        </div>

        {bookedNotice && (
          <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-green-50 border border-green-200 text-xs text-green-900">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" />
              <span>{bookedNotice}</span>
            </div>
            <Link to="/student/mentors" className="font-semibold underline">
              Go to My Bookings
            </Link>
          </div>
        )}

        {/* Hero Profile Card */}
        <Card>
          <CardContent className="p-6 space-y-5">
            <div className="flex items-start gap-5 flex-wrap">
              <Avatar className="w-16 h-16 shrink-0">
                <AvatarImage src={mentor.avatar_url ?? ""} alt={mentor.full_name} />
                <AvatarFallback className="text-xl font-bold bg-violet-100 text-violet-700">
                  {getInitials(mentor.full_name)}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0 space-y-2">
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h1 className="text-xl font-display font-bold text-navy-900">{mentor.full_name}</h1>
                      <Badge variant="violet" className="text-xs">
                        {MENTOR_TYPE_LABELS[mentor.mentor_type]}
                      </Badge>
                    </div>
                    <p className="text-sm text-navy-800 font-medium mt-0.5">{mentor.headline}</p>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground mt-1.5 flex-wrap">
                      <span className="flex items-center gap-1">
                        <Briefcase className="w-3.5 h-3.5" /> {mentor.current_role} @ {mentor.company} ({mentor.years_experience}y exp)
                      </span>
                      {mentor.education && (
                        <span className="flex items-center gap-1">
                          <GraduationCap className="w-3.5 h-3.5" /> {mentor.education}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    {mentor.is_paid ? (
                      <div>
                        <div className="text-lg font-bold text-navy-900">
                          ₹{mentor.hourly_rate?.toLocaleString()}/hr
                        </div>
                        <div className="text-[11px] text-muted-foreground">Direct arrangement</div>
                      </div>
                    ) : (
                      <Badge variant="green" className="text-xs px-2.5 py-1">Free Mentoring</Badge>
                    )}
                  </div>
                </div>

                {/* Rating & External Links */}
                <div className="flex items-center justify-between gap-4 flex-wrap pt-1">
                  <div className="flex items-center gap-1.5 text-sm">
                    <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                    {mentor.rating_avg !== null ? (
                      <>
                        <span className="font-semibold text-navy-900">{mentor.rating_avg}</span>
                        <span className="text-xs text-muted-foreground">
                          ({mentor.review_count} genuine review{mentor.review_count === 1 ? "" : "s"})
                        </span>
                      </>
                    ) : (
                      <span className="text-xs text-muted-foreground">No reviews yet</span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    {mentor.linkedin_url && (
                      <Button size="sm" variant="outline" asChild className="h-7 text-xs">
                        <a href={mentor.linkedin_url} target="_blank" rel="noreferrer">
                          <Link2 className="w-3.5 h-3.5 mr-1" /> LinkedIn <ExternalLink className="w-3 h-3 ml-1" />
                        </a>
                      </Button>
                    )}
                    {mentor.github_url && (
                      <Button size="sm" variant="outline" asChild className="h-7 text-xs">
                        <a href={mentor.github_url} target="_blank" rel="noreferrer">
                          <Code2 className="w-3.5 h-3.5 mr-1" /> GitHub <ExternalLink className="w-3 h-3 ml-1" />
                        </a>
                      </Button>
                    )}
                    {mentor.portfolio_url && (
                      <Button size="sm" variant="outline" asChild className="h-7 text-xs">
                        <a href={mentor.portfolio_url} target="_blank" rel="noreferrer">
                          <Globe className="w-3.5 h-3.5 mr-1" /> Portfolio <ExternalLink className="w-3 h-3 ml-1" />
                        </a>
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-border">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">About</h2>
              <p className="text-sm text-navy-800 leading-relaxed">{mentor.bio}</p>
            </div>
          </CardContent>
        </Card>

        {/* Details Grid */}
        <div className="grid md:grid-cols-2 gap-5">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Expertise & Technologies</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="text-xs font-medium text-muted-foreground mb-1.5">Domain Expertise</div>
                <div className="flex flex-wrap gap-1.5">
                  {mentor.expertise.map((e) => (
                    <Badge key={e} variant="navy" className="text-xs">{e}</Badge>
                  ))}
                </div>
              </div>
              <div>
                <div className="text-xs font-medium text-muted-foreground mb-1.5">Technologies & Tools</div>
                <div className="flex flex-wrap gap-1.5">
                  {mentor.technologies.map((t) => (
                    <Badge key={t} variant="secondary" className="text-xs">{t}</Badge>
                  ))}
                </div>
              </div>
              <div>
                <div className="text-xs font-medium text-muted-foreground mb-1.5">Supported Career Paths</div>
                <div className="flex flex-wrap gap-1.5">
                  {mentor.career_paths.map((cp) => (
                    <Badge key={cp} variant="outline" className="text-xs">{cp}</Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Session Details & Topics</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-muted/50">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" /> Duration
                </span>
                <span className="font-semibold text-navy-900">{mentor.session_duration} minutes</span>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-muted/50">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Languages className="w-3.5 h-3.5" /> Languages
                </span>
                <span className="font-semibold text-navy-900">{mentor.languages.join(", ")}</span>
              </div>
              <div>
                <div className="text-xs font-medium text-muted-foreground mb-1.5">Mentoring Topics</div>
                <div className="flex flex-wrap gap-1.5">
                  {mentor.mentoring_topics.map((t) => (
                    <Badge key={t} variant="outline" className="text-xs">{t}</Badge>
                  ))}
                </div>
              </div>
              <div>
                <div className="text-xs font-medium text-muted-foreground mb-1.5 flex items-center gap-1">
                  <Users className="w-3.5 h-3.5" /> Ideal For
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {mentor.target_students.map((s) => (
                    <Badge key={s} variant="secondary" className="text-xs">{s}</Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Weekly Availability */}
          <Card className="md:col-span-2">
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Calendar className="w-4 h-4 text-primary" /> Weekly Availability
              </CardTitle>
              <Button size="sm" onClick={() => setShowBooking(true)}>
                Select Slot & Book
              </Button>
            </CardHeader>
            <CardContent>
              {mentor.availability.length === 0 ? (
                <p className="text-xs text-muted-foreground">No weekly slots configured yet.</p>
              ) : (
                <div className="grid sm:grid-cols-3 gap-2.5">
                  {mentor.availability.map((slot) => (
                    <div
                      key={slot.id}
                      className="p-3 rounded-xl border border-border bg-muted/30 flex items-center justify-between text-xs"
                    >
                      <span className="font-semibold text-navy-900">{DAYS[slot.day_of_week]}</span>
                      <span className="text-muted-foreground">{slot.start_time} – {slot.end_time}</span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Genuine Reviews */}
          <Card className="md:col-span-2">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Star className="w-4 h-4 text-amber-500 fill-amber-400" />
                Genuine Student Reviews ({mentor.review_count})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {mentor.reviews.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No reviews yet. Reviews are submitted by students after completing a session.
                </p>
              ) : (
                mentor.reviews.map((rev) => (
                  <div key={rev.id} className="p-4 rounded-xl border border-border space-y-1.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-navy-900">{rev.student_name}</span>
                        {rev.session_topic && (
                          <Badge variant="secondary" className="text-[10px]">{rev.session_topic}</Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        {Array.from({ length: rev.rating }).map((_, idx) => (
                          <Star key={idx} className="w-3 h-3 fill-amber-400 text-amber-400" />
                        ))}
                        <span className="text-[11px] text-muted-foreground ml-1.5">
                          {new Date(rev.created_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">{rev.comment}</p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {showBooking && (
        <BookingModal
          mentor={mentor}
          studentId={studentId}
          studentName={studentName}
          studentCollege="CareerOS Student"
          onClose={() => setShowBooking(false)}
          onBooked={(created) => {
            setShowBooking(false)
            setBookedNotice(
              `Session requested for ${created.session_date} (${created.start_time}–${created.end_time}). Status: Pending.`
            )
          }}
        />
      )}
    </StudentShell>
  )
}
