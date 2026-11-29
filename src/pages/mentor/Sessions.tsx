import React, { useEffect, useMemo, useState } from "react"
import {
  CalendarClock,
  Clock,
  Video,
  CheckCircle2,
  Save,
  XCircle,
  MessageSquare,
} from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import MentorShell from "@/components/layouts/MentorShell"
import { useAuth } from "@/contexts/AuthContext"
import { getInitials } from "@/lib/utils"
import {
  fetchMentorBookings,
  updateBooking,
  type BookingItem,
} from "@/services/mentorService"

export default function MentorSessions() {
  const { user } = useAuth()
  const mentorId = user?.id ?? "demo-mentor-001"

  const [tab, setTab] = useState<"upcoming" | "completed" | "cancelled">("upcoming")
  const [bookings, setBookings] = useState<BookingItem[]>([])
  const [loading, setLoading] = useState(true)
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({})
  const [linkDraft, setLinkDraft] = useState<Record<string, string>>({})
  const [savedId, setSavedId] = useState<string | null>(null)

  async function loadSessions() {
    setLoading(true)
    const rows = await fetchMentorBookings(mentorId)
    setBookings(rows)
    const nMap: Record<string, string> = {}
    const lMap: Record<string, string> = {}
    for (const r of rows) {
      nMap[r.id] = r.mentor_notes ?? ""
      lMap[r.id] = r.meeting_link ?? ""
    }
    setNotesDraft(nMap)
    setLinkDraft(lMap)
    setLoading(false)
  }

  useEffect(() => {
    loadSessions()
  }, [mentorId])

  const filtered = useMemo(() => {
    if (tab === "upcoming") return bookings.filter((b) => b.status === "Accepted")
    if (tab === "completed") return bookings.filter((b) => b.status === "Completed")
    return bookings.filter((b) => b.status === "Cancelled" || b.status === "Declined")
  }, [bookings, tab])

  async function handleSaveNotes(id: string) {
    await updateBooking(id, {
      mentor_notes: notesDraft[id] ?? "",
      meeting_link: linkDraft[id]?.trim() || null,
    })
    setSavedId(id)
    setTimeout(() => setSavedId(null), 2000)
    await loadSessions()
  }

  async function handleComplete(id: string) {
    await updateBooking(id, {
      status: "Completed",
      mentor_notes: notesDraft[id] ?? "",
      completed_at: new Date().toISOString(),
    })
    await loadSessions()
  }

  async function handleCancel(id: string) {
    await updateBooking(id, {
      status: "Cancelled",
      cancelled_by: "mentor",
      cancellation_reason: "Cancelled by mentor",
    })
    await loadSessions()
  }

  return (
    <MentorShell title="Sessions">
      <div className="p-4 md:p-6 space-y-6 max-w-4xl mx-auto">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h2 className="text-lg font-display font-bold text-navy-900">Mentoring Sessions</h2>
            <p className="text-sm text-muted-foreground">
              Manage upcoming sessions, add mentoring notes, and mark sessions as completed
            </p>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant={tab === "upcoming" ? "navy" : "outline"} onClick={() => setTab("upcoming")}>
              Upcoming ({bookings.filter((b) => b.status === "Accepted").length})
            </Button>
            <Button size="sm" variant={tab === "completed" ? "navy" : "outline"} onClick={() => setTab("completed")}>
              Completed ({bookings.filter((b) => b.status === "Completed").length})
            </Button>
            <Button size="sm" variant={tab === "cancelled" ? "navy" : "outline"} onClick={() => setTab("cancelled")}>
              Past / Cancelled ({bookings.filter((b) => b.status === "Cancelled" || b.status === "Declined").length})
            </Button>
          </div>
        </div>

        {loading ? (
          <Card className="h-36 animate-pulse" />
        ) : filtered.length === 0 ? (
          <Card>
            <CardContent className="p-10 text-center text-sm text-muted-foreground">
              No {tab} sessions yet.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {filtered.map((s) => (
              <Card key={s.id}>
                <CardContent className="p-5 space-y-4">
                  <div className="flex items-start justify-between gap-4 flex-wrap">
                    <div className="flex items-center gap-3">
                      <Avatar className="w-10 h-10">
                        <AvatarFallback className="bg-navy-100 text-navy-700 text-xs font-bold">
                          {getInitials(s.student_name)}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-semibold text-sm text-navy-900">{s.student_name}</h3>
                          <Badge variant="outline" className="text-[11px]">{s.session_type}</Badge>
                          {s.is_paid ? (
                            <Badge variant="secondary" className="text-[11px]">₹{s.price_amount}</Badge>
                          ) : (
                            <Badge variant="green" className="text-[11px]">Free</Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-3 text-xs text-muted-foreground mt-1 flex-wrap">
                          <span className="flex items-center gap-1">
                            <CalendarClock className="w-3 h-3" /> {s.session_date} · {s.start_time} – {s.end_time}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" /> {s.duration_minutes} min
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      {s.status === "Accepted" && (
                        <>
                          {linkDraft[s.id] && (
                            <Button size="sm" variant="navy" asChild className="h-8 text-xs">
                              <a href={linkDraft[s.id]} target="_blank" rel="noreferrer">
                                <Video className="w-3.5 h-3.5 mr-1.5" /> Join Call
                              </a>
                            </Button>
                          )}
                          <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => handleComplete(s.id)}>
                            <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-green-600" /> Mark Completed
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-8 text-xs text-destructive hover:text-destructive"
                            onClick={() => handleCancel(s.id)}
                          >
                            <XCircle className="w-3.5 h-3.5 mr-1" /> Cancel
                          </Button>
                        </>
                      )}
                      {s.status === "Completed" && (
                        <Badge variant="green" className="gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Completed
                        </Badge>
                      )}
                      {(s.status === "Cancelled" || s.status === "Declined") && (
                        <Badge variant="secondary">{s.status}</Badge>
                      )}
                    </div>
                  </div>

                  {/* Student objectives */}
                  <div className="p-3 rounded-lg bg-muted/40 text-xs space-y-1">
                    <div className="font-medium text-navy-900">Student Objectives</div>
                    <p className="text-muted-foreground">{s.objectives}</p>
                  </div>

                  {/* Meeting link + Mentor Notes */}
                  {(s.status === "Accepted" || s.status === "Completed") && (
                    <div className="space-y-2.5 pt-1 border-t border-border">
                      {s.status === "Accepted" && (
                        <div className="space-y-1">
                          <label className="text-xs font-medium text-navy-900">Meeting Link</label>
                          <Input
                            placeholder="https://meet.google.com/..."
                            value={linkDraft[s.id] ?? ""}
                            onChange={(e) => setLinkDraft({ ...linkDraft, [s.id]: e.target.value })}
                            className="h-8 text-xs"
                          />
                        </div>
                      )}
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-navy-900 flex items-center gap-1.5">
                          <MessageSquare className="w-3.5 h-3.5 text-primary" /> Session Notes & Action Items
                        </label>
                        <Textarea
                          rows={2}
                          placeholder="Add notes, feedback, or action items for this session..."
                          value={notesDraft[s.id] ?? ""}
                          onChange={(e) => setNotesDraft({ ...notesDraft, [s.id]: e.target.value })}
                          className="text-xs"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => handleSaveNotes(s.id)}>
                          <Save className="w-3 h-3 mr-1" /> Save Notes
                        </Button>
                        {savedId === s.id && (
                          <span className="text-xs text-green-600 font-medium">Saved</span>
                        )}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </MentorShell>
  )
}
