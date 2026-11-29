import React, { useEffect, useMemo, useState } from "react"
import { Check, X, Clock, MessageSquare, AlertCircle, Link2 } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import MentorShell from "@/components/layouts/MentorShell"
import { useAuth } from "@/contexts/AuthContext"
import { getInitials } from "@/lib/utils"
import {
  fetchMentorBookings,
  updateBooking,
  type BookingItem,
  type BookingStatus,
} from "@/services/mentorService"

const STATUS_BADGE: Record<BookingStatus, "amber" | "green" | "destructive" | "secondary" | "navy"> = {
  Pending: "amber",
  Accepted: "green",
  Declined: "destructive",
  Cancelled: "secondary",
  Completed: "navy",
}

export default function MentorRequests() {
  const { user } = useAuth()
  const mentorId = user?.id ?? "demo-mentor-001"

  const [bookings, setBookings] = useState<BookingItem[]>([])
  const [filter, setFilter] = useState<"Pending" | "Accepted" | "Declined" | "Cancelled" | "all">("Pending")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [meetingLinks, setMeetingLinks] = useState<Record<string, string>>({})
  const [declineReasons, setDeclineReasons] = useState<Record<string, string>>({})
  const [decliningId, setDecliningId] = useState<string | null>(null)

  async function loadRequests() {
    setLoading(true)
    const rows = await fetchMentorBookings(mentorId)
    setBookings(rows)
    setLoading(false)
  }

  useEffect(() => {
    loadRequests()
  }, [mentorId])

  const filtered = useMemo(() => {
    if (filter === "all") return bookings
    return bookings.filter((b) => b.status === filter)
  }, [bookings, filter])

  async function handleAccept(b: BookingItem) {
    setError(null)
    const link = meetingLinks[b.id]?.trim() || null
    const res = await updateBooking(b.id, {
      status: "Accepted",
      meeting_link: link,
    })
    if (res.error) {
      setError(res.error)
      return
    }
    await loadRequests()
  }

  async function handleDecline(b: BookingItem) {
    setError(null)
    const reason = declineReasons[b.id]?.trim() || "Unable to accommodate this time slot"
    const res = await updateBooking(b.id, {
      status: "Declined",
      decline_reason: reason,
    })
    if (res.error) {
      setError(res.error)
      return
    }
    setDecliningId(null)
    await loadRequests()
  }

  return (
    <MentorShell title="Requests">
      <div className="p-4 md:p-6 space-y-6 max-w-4xl mx-auto">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h2 className="text-lg font-display font-bold text-navy-900">Mentorship Requests</h2>
            <p className="text-sm text-muted-foreground">
              Review incoming student session requests, inspect objectives, and accept or decline
            </p>
          </div>
          <div className="flex gap-1.5 flex-wrap">
            {(["Pending", "Accepted", "Declined", "Cancelled", "all"] as const).map((st) => (
              <Button
                key={st}
                size="sm"
                variant={filter === st ? "navy" : "outline"}
                onClick={() => setFilter(st)}
                className="h-8 text-xs capitalize"
              >
                {st === "all" ? `All (${bookings.length})` : `${st} (${bookings.filter((b) => b.status === st).length})`}
              </Button>
            ))}
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-destructive/10 border border-destructive/30 text-xs text-destructive">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="space-y-3">
            {[1, 2].map((i) => <Card key={i} className="h-32 animate-pulse" />)}
          </div>
        ) : filtered.length === 0 ? (
          <Card>
            <CardContent className="p-10 text-center text-sm text-muted-foreground">
              No {filter === "all" ? "" : filter.toLowerCase()} requests right now.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {filtered.map((req) => (
              <Card key={req.id}>
                <CardContent className="p-5 flex flex-col sm:flex-row sm:items-start gap-4">
                  <Avatar className="w-10 h-10 shrink-0">
                    <AvatarFallback className="bg-violet-100 text-violet-700 font-bold text-xs">
                      {getInitials(req.student_name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0 space-y-2.5">
                    <div className="flex items-start justify-between gap-2 flex-wrap">
                      <div>
                        <h3 className="font-semibold text-sm text-navy-900">{req.student_name}</h3>
                        <p className="text-xs text-muted-foreground">{req.student_college || "CareerOS Student"}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        {req.is_paid ? (
                          <Badge variant="secondary" className="text-[11px]">₹{req.price_amount}</Badge>
                        ) : (
                          <Badge variant="green" className="text-[11px]">Free</Badge>
                        )}
                        <Badge variant={STATUS_BADGE[req.status]}>{req.status}</Badge>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 text-xs text-primary font-medium flex-wrap">
                      <span className="flex items-center gap-1">
                        <MessageSquare className="w-3.5 h-3.5" /> {req.session_type}
                      </span>
                      <span className="text-muted-foreground font-normal flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {req.session_date} · {req.start_time} – {req.end_time} ({req.duration_minutes}m)
                      </span>
                    </div>

                    <p className="text-sm text-muted-foreground leading-relaxed">{req.objectives}</p>

                    {req.decline_reason && (
                      <p className="text-xs text-destructive">Decline reason: {req.decline_reason}</p>
                    )}

                    {req.status === "Pending" && (
                      <div className="space-y-2 pt-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <div className="relative flex-1 min-w-[200px]">
                            <Link2 className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
                            <Input
                              placeholder="Optional meeting link (e.g. Google Meet / Zoom)..."
                              value={meetingLinks[req.id] ?? ""}
                              onChange={(e) => setMeetingLinks({ ...meetingLinks, [req.id]: e.target.value })}
                              className="h-8 pl-8 text-xs"
                            />
                          </div>
                          <Button size="sm" className="h-8 text-xs" onClick={() => handleAccept(req)}>
                            <Check className="w-3.5 h-3.5 mr-1" /> Accept
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 text-xs"
                            onClick={() => setDecliningId(decliningId === req.id ? null : req.id)}
                          >
                            <X className="w-3.5 h-3.5 mr-1" /> Decline
                          </Button>
                        </div>

                        {decliningId === req.id && (
                          <div className="flex items-center gap-2 p-2.5 rounded-lg bg-destructive/5 border border-destructive/20">
                            <Input
                              placeholder="Optional reason for declining..."
                              value={declineReasons[req.id] ?? ""}
                              onChange={(e) => setDeclineReasons({ ...declineReasons, [req.id]: e.target.value })}
                              className="h-8 text-xs"
                            />
                            <Button size="sm" variant="destructive" className="h-8 text-xs shrink-0" onClick={() => handleDecline(req)}>
                              Confirm Decline
                            </Button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </MentorShell>
  )
}
