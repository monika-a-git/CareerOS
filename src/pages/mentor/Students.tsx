import React, { useEffect, useState } from "react"
import { ArrowUpRight, GraduationCap, Target, X, Calendar, MessageSquare } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Progress } from "@/components/ui/progress"
import MentorShell from "@/components/layouts/MentorShell"
import { useAuth } from "@/contexts/AuthContext"
import { getInitials } from "@/lib/utils"
import {
  fetchPermittedStudentsForMentor,
  type PermittedStudentSummary,
} from "@/services/mentorService"

export default function MentorStudents() {
  const { user } = useAuth()
  const mentorId = user?.id ?? "demo-mentor-001"

  const [students, setStudents] = useState<PermittedStudentSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedStudent, setSelectedStudent] = useState<PermittedStudentSummary | null>(null)

  useEffect(() => {
    setLoading(true)
    fetchPermittedStudentsForMentor(mentorId)
      .then((list) => setStudents(list))
      .finally(() => setLoading(false))
  }, [mentorId])

  return (
    <MentorShell title="Students">
      <div className="p-4 md:p-6 space-y-6 max-w-5xl mx-auto">
        <div>
          <h2 className="text-lg font-display font-bold text-navy-900">Your Mentees</h2>
          <p className="text-sm text-muted-foreground">
            Permitted profiles, career readiness, skills, and session history for students who booked with you
          </p>
        </div>

        {loading ? (
          <div className="grid md:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => <Card key={i} className="h-48 animate-pulse" />)}
          </div>
        ) : students.length === 0 ? (
          <Card>
            <CardContent className="p-10 text-center text-sm text-muted-foreground">
              Students appear here once they submit a mentorship request to you.
            </CardContent>
          </Card>
        ) : (
          <div className="grid md:grid-cols-3 gap-4">
            {students.map((s) => (
              <Card key={s.student_id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-5 space-y-4">
                  <div className="flex items-center gap-3">
                    <Avatar className="w-10 h-10">
                      <AvatarFallback className="bg-violet-100 text-violet-700 font-bold text-xs">
                        {getInitials(s.full_name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <h3 className="font-semibold text-sm text-navy-900 truncate">{s.full_name}</h3>
                      <p className="text-xs text-muted-foreground truncate">
                        {[s.college, s.academic_year].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs gap-2">
                    <Badge variant="violet" className="truncate">{s.target_career}</Badge>
                    <span className="text-muted-foreground shrink-0">{s.sessions_count} session{s.sessions_count === 1 ? "" : "s"}</span>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-muted-foreground">Career readiness</span>
                      <span className="font-semibold text-navy-900">{s.career_readiness}%</span>
                    </div>
                    <Progress value={s.career_readiness} className="h-1.5" />
                  </div>

                  {s.skills.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {s.skills.slice(0, 3).map((sk) => (
                        <Badge key={sk.name} variant="secondary" className="text-[10px]">
                          {sk.name}
                        </Badge>
                      ))}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => setSelectedStudent(s)}
                    className="w-full flex items-center justify-center gap-1 text-xs font-medium text-primary hover:underline pt-1"
                  >
                    View permitted details <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Permitted Student Detail Modal */}
      {selectedStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/60 backdrop-blur-xs">
          <div className="bg-card border border-border rounded-2xl shadow-xl w-full max-w-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-border sticky top-0 bg-card">
              <div className="flex items-center gap-3">
                <Avatar className="w-10 h-10">
                  <AvatarFallback className="bg-violet-100 text-violet-700 font-bold text-xs">
                    {getInitials(selectedStudent.full_name)}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h3 className="font-display font-bold text-base text-navy-900">
                    {selectedStudent.full_name}
                  </h3>
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <GraduationCap className="w-3.5 h-3.5" />
                    {[selectedStudent.college, selectedStudent.degree, selectedStudent.branch, selectedStudent.academic_year]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                className="p-1.5 rounded-lg text-muted-foreground hover:bg-muted"
                aria-label="Close student details"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-5 text-xs">
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-muted/40 space-y-1">
                  <div className="text-muted-foreground flex items-center gap-1">
                    <Target className="w-3.5 h-3.5 text-primary" /> Target Career
                  </div>
                  <div className="font-semibold text-navy-900 text-sm">{selectedStudent.target_career}</div>
                </div>
                <div className="p-3 rounded-xl bg-muted/40 space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Career Readiness</span>
                    <span className="font-semibold text-navy-900">{selectedStudent.career_readiness}%</span>
                  </div>
                  <Progress value={selectedStudent.career_readiness} className="h-1.5" />
                </div>
              </div>

              {selectedStudent.roadmap_phase && (
                <div className="p-3 rounded-xl border border-border bg-background">
                  <span className="text-muted-foreground">Current Roadmap Phase: </span>
                  <span className="font-semibold text-navy-900">{selectedStudent.roadmap_phase}</span>
                </div>
              )}

              {selectedStudent.skills.length > 0 && (
                <div className="space-y-1.5">
                  <div className="font-semibold text-navy-900">Reported & Verified Skills</div>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedStudent.skills.map((sk) => (
                      <Badge key={sk.name} variant="secondary" className="text-[11px]">
                        {sk.name} (L{sk.level})
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <div className="font-semibold text-navy-900 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-primary" /> Sessions with You ({selectedStudent.bookings.length})
                </div>
                <div className="space-y-2">
                  {selectedStudent.bookings.map((b) => (
                    <div key={b.id} className="p-3 rounded-xl border border-border space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-navy-900">
                          {b.session_type} · {b.session_date} ({b.start_time}–{b.end_time})
                        </span>
                        <Badge variant={b.status === "Completed" ? "green" : b.status === "Accepted" ? "navy" : "amber"}>
                          {b.status}
                        </Badge>
                      </div>
                      <p className="text-muted-foreground">{b.objectives}</p>
                      {b.mentor_notes && (
                        <div className="p-2 rounded-lg bg-blue-50/70 text-navy-900 flex items-start gap-1.5">
                          <MessageSquare className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
                          <span>{b.mentor_notes}</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end pt-2 border-t border-border">
                <Button size="sm" variant="outline" onClick={() => setSelectedStudent(null)}>
                  Close
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </MentorShell>
  )
}
