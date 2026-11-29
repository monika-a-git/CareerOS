import React, { useEffect, useMemo, useState } from "react"
import { Calendar, Clock, X, CheckCircle2, AlertCircle, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { getInitials, cn } from "@/lib/utils"
import {
  createBooking,
  fetchMentorBusyBookings,
  formatLocalDate,
  getAvailableSlotsForDate,
  type BookingItem,
  type MentorDirectoryItem,
} from "@/services/mentorService"

const DAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

interface BookingModalProps {
  mentor: MentorDirectoryItem
  studentId: string
  studentName: string
  studentCollege: string
  suggestedSessionType?: string
  suggestedFocus?: string
  onClose: () => void
  onBooked: (booking: BookingItem) => void
}

export function BookingModal({
  mentor,
  studentId,
  studentName,
  studentCollege,
  suggestedSessionType,
  suggestedFocus,
  onClose,
  onBooked,
}: BookingModalProps) {
  const [busyBookings, setBusyBookings] = useState<BookingItem[]>([])
  const [loadingSlots, setLoadingSlots] = useState(true)
  const [selectedDate, setSelectedDate] = useState("")
  const [selectedSlot, setSelectedSlot] = useState<{ start_time: string; end_time: string } | null>(null)
  const [sessionType, setSessionType] = useState(
    suggestedSessionType && mentor.session_types.includes(suggestedSessionType)
      ? suggestedSessionType
      : mentor.session_types[0] ?? "1:1 Career Guidance"
  )
  const [objectives, setObjectives] = useState(
    suggestedFocus ? `Focus: ${suggestedFocus}. ` : ""
  )
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const upcomingDates = useMemo(() => {
    const availDays = new Set(mentor.availability.map((a) => a.day_of_week))
    const dates: { dateStr: string; label: string; dayShort: string; hasAvailability: boolean }[] = []
    for (let i = 0; i < 14; i++) {
      const d = new Date()
      d.setDate(d.getDate() + i)
      const dateStr = formatLocalDate(d)
      const dow = d.getDay()
      dates.push({
        dateStr,
        label: i === 0 ? "Today" : i === 1 ? "Tomorrow" : `${d.getDate()} ${d.toLocaleString("en", { month: "short" })}`,
        dayShort: DAY_SHORT[dow],
        hasAvailability: availDays.has(dow),
      })
    }
    return dates
  }, [mentor.availability])

  useEffect(() => {
    let active = true
    setLoadingSlots(true)
    fetchMentorBusyBookings(mentor.id)
      .then((rows) => {
        if (!active) return
        setBusyBookings(rows)
        const firstAvailable = upcomingDates.find((d) => d.hasAvailability) ?? upcomingDates[0]
        if (firstAvailable) setSelectedDate(firstAvailable.dateStr)
      })
      .finally(() => {
        if (active) setLoadingSlots(false)
      })
    return () => {
      active = false
    }
  }, [mentor.id, upcomingDates])

  const slots = useMemo(() => {
    if (!selectedDate) return []
    return getAvailableSlotsForDate(mentor, selectedDate, busyBookings)
  }, [mentor, selectedDate, busyBookings])

  useEffect(() => {
    const firstFree = slots.find((s) => !s.isBooked)
    setSelectedSlot(firstFree ? { start_time: firstFree.start_time, end_time: firstFree.end_time } : null)
  }, [slots])

  const sessionPrice =
    mentor.is_paid && mentor.hourly_rate
      ? Math.round((mentor.hourly_rate * (mentor.session_duration || 60)) / 60)
      : 0

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (!selectedDate || !selectedSlot) {
      setError("Please select an available date and time slot.")
      return
    }
    if (objectives.trim().length < 10) {
      setError("Please share at least a brief objective (10+ characters) so your mentor can prepare.")
      return
    }

    setSubmitting(true)
    const res = await createBooking({
      mentor,
      student_id: studentId,
      student_name: studentName,
      student_college: studentCollege,
      session_date: selectedDate,
      start_time: selectedSlot.start_time,
      end_time: selectedSlot.end_time,
      session_type: sessionType,
      objectives: objectives.trim(),
    })
    setSubmitting(false)

    if (res.error) {
      setError(res.error)
      return
    }
    if (res.booking) {
      onBooked(res.booking)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/60 backdrop-blur-xs">
      <div className="bg-card border border-border rounded-2xl shadow-xl w-full max-w-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-border sticky top-0 bg-card z-10">
          <div className="flex items-center gap-3 min-w-0">
            <Avatar className="w-10 h-10 shrink-0">
              <AvatarImage src={mentor.avatar_url ?? ""} />
              <AvatarFallback className="bg-violet-100 text-violet-700 font-bold text-xs">
                {getInitials(mentor.full_name)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <h3 className="font-display font-bold text-base text-navy-900 truncate">
                Book Session with {mentor.full_name}
              </h3>
              <p className="text-xs text-muted-foreground truncate">
                {mentor.current_role} @ {mentor.company} · {mentor.session_duration} min
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label="Close booking modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-5">
          {/* Pricing notice */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-muted/50 border border-border text-xs">
            <span className="text-muted-foreground">Session Pricing</span>
            {mentor.is_paid ? (
              <div className="text-right">
                <span className="font-semibold text-navy-900">
                  ₹{sessionPrice.toLocaleString()} / session
                </span>
                <span className="text-muted-foreground ml-1.5">(₹{mentor.hourly_rate?.toLocaleString()}/hr · Direct arrangement)</span>
              </div>
            ) : (
              <Badge variant="green">Free Community Session</Badge>
            )}
          </div>

          {suggestedFocus && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-violet-50 border border-violet-200 text-xs text-violet-900">
              <Sparkles className="w-4 h-4 text-violet-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold">AI Suggested Focus:</span> {suggestedFocus}
              </div>
            </div>
          )}

          {/* Date selection */}
          <div className="space-y-2">
            <Label className="text-xs font-semibold flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-primary" /> 1. Select Date
            </Label>
            <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5">
              {upcomingDates.map((d) => {
                const isSelected = selectedDate === d.dateStr
                return (
                  <button
                    key={d.dateStr}
                    type="button"
                    disabled={!d.hasAvailability}
                    onClick={() => setSelectedDate(d.dateStr)}
                    className={cn(
                      "p-2 rounded-lg border text-center transition-all text-xs",
                      isSelected
                        ? "bg-navy-900 text-white border-navy-900"
                        : d.hasAvailability
                        ? "bg-background border-border hover:border-navy-400 text-navy-900"
                        : "bg-muted/40 border-border/50 text-muted-foreground/50 cursor-not-allowed"
                    )}
                  >
                    <div className="text-[10px] opacity-80">{d.dayShort}</div>
                    <div className="font-semibold truncate">{d.label}</div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Slot selection */}
          <div className="space-y-2">
            <Label className="text-xs font-semibold flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-primary" /> 2. Select Available Time Slot
            </Label>
            {loadingSlots ? (
              <div className="text-xs text-muted-foreground py-3">Checking mentor availability…</div>
            ) : slots.length === 0 ? (
              <div className="text-xs text-muted-foreground p-3 rounded-lg bg-muted/40">
                No open slots on this date. Choose another highlighted date above.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {slots.map((slot) => {
                  const isSelected =
                    selectedSlot?.start_time === slot.start_time &&
                    selectedSlot?.end_time === slot.end_time
                  return (
                    <button
                      key={`${slot.start_time}-${slot.end_time}`}
                      type="button"
                      disabled={slot.isBooked}
                      onClick={() => setSelectedSlot({ start_time: slot.start_time, end_time: slot.end_time })}
                      className={cn(
                        "px-3 py-2 rounded-lg border text-xs font-medium transition-all flex items-center justify-between",
                        slot.isBooked
                          ? "bg-muted/50 border-border text-muted-foreground line-through cursor-not-allowed"
                          : isSelected
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-background border-border hover:border-primary/60 text-navy-900"
                      )}
                    >
                      <span>{slot.start_time} – {slot.end_time}</span>
                      {slot.isBooked && <span className="text-[10px] no-underline ml-1">Booked</span>}
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {/* Session Type */}
          <div className="space-y-2">
            <Label className="text-xs font-semibold">3. Session Type</Label>
            <div className="flex flex-wrap gap-2">
              {mentor.session_types.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setSessionType(t)}
                  className={cn(
                    "px-3 py-1.5 rounded-full text-xs font-medium border transition-all",
                    sessionType === t
                      ? "bg-navy-900 text-white border-navy-900"
                      : "bg-background border-border text-muted-foreground hover:border-navy-400"
                  )}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* Objectives */}
          <div className="space-y-2">
            <Label htmlFor="booking-objectives" className="text-xs font-semibold">
              4. Session Objectives & Context
            </Label>
            <Textarea
              id="booking-objectives"
              rows={3}
              value={objectives}
              onChange={(e) => setObjectives(e.target.value)}
              placeholder="Share what you'd like to achieve in this session (e.g. review my ML project, discuss roadmap phase 2, mock interview)..."
            />
          </div>

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-destructive/10 border border-destructive/30 text-xs text-destructive">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting || !selectedSlot}>
              <CheckCircle2 className="w-4 h-4 mr-1.5" />
              {submitting ? "Submitting Request…" : "Submit Booking Request"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
