import React, { useEffect, useState } from "react"
import { Calendar, Plus, Trash2, Save, CheckCircle2, Clock } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import MentorShell from "@/components/layouts/MentorShell"
import { useAuth } from "@/contexts/AuthContext"
import {
  fetchMentorBookings,
  fetchMentorById,
  saveMentorAvailability,
  type BookingItem,
  type MentorAvailabilitySlot,
} from "@/services/mentorService"

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]

export default function MentorAvailability() {
  const { user } = useAuth()
  const mentorId = user?.id ?? "demo-mentor-001"

  const [slots, setSlots] = useState<Omit<MentorAvailabilitySlot, "mentor_id">[]>([])
  const [isPaid, setIsPaid] = useState(false)
  const [rate, setRate] = useState("1500")
  const [duration, setDuration] = useState("60")
  const [bookedSlots, setBookedSlots] = useState<BookingItem[]>([])
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    Promise.all([fetchMentorById(mentorId), fetchMentorBookings(mentorId)]).then(([m, bList]) => {
      if (m) {
        setSlots(
          m.availability.map((a) => ({
            id: a.id,
            day_of_week: a.day_of_week,
            start_time: a.start_time,
            end_time: a.end_time,
          }))
        )
        setIsPaid(m.is_paid)
        setRate(String(m.hourly_rate ?? 1500))
        setDuration(String(m.session_duration || 60))
      }
      setBookedSlots(bList.filter((b) => b.status === "Pending" || b.status === "Accepted"))
    })
  }, [mentorId])

  function addSlot() {
    setSlots((s) => [
      ...s,
      { id: `av-${Date.now()}`, day_of_week: 1, start_time: "18:00", end_time: "20:00" },
    ])
  }

  function removeSlot(id: string) {
    setSlots((s) => s.filter((x) => x.id !== id))
  }

  async function handleSave() {
    setSaving(true)
    await saveMentorAvailability(mentorId, slots, {
      is_paid: isPaid,
      hourly_rate: isPaid ? parseFloat(rate) || 0 : null,
      session_duration: parseInt(duration, 10) || 60,
    })
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2500)
  }

  return (
    <MentorShell title="Availability">
      <div className="p-4 md:p-6 space-y-6 max-w-3xl mx-auto">
        <div>
          <h2 className="text-lg font-display font-bold text-navy-900">Availability & Pricing</h2>
          <p className="text-sm text-muted-foreground">
            Set your weekly mentoring windows, session duration, and free or paid session pricing
          </p>
        </div>

        <Card>
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Calendar className="w-4 h-4 text-navy-700" /> Weekly Time Slots
            </CardTitle>
            <Button size="sm" variant="outline" onClick={addSlot}>
              <Plus className="w-3.5 h-3.5 mr-1" /> Add Slot
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {slots.length === 0 ? (
              <p className="text-xs text-muted-foreground py-2">
                No weekly slots set. Add at least one slot so students can book you.
              </p>
            ) : (
              slots.map((slot) => (
                <div key={slot.id} className="flex items-center gap-3 flex-wrap p-3 bg-muted/40 rounded-lg">
                  <select
                    value={slot.day_of_week}
                    onChange={(e) =>
                      setSlots((prev) =>
                        prev.map((x) =>
                          x.id === slot.id ? { ...x, day_of_week: Number(e.target.value) } : x
                        )
                      )
                    }
                    className="h-9 rounded-lg border border-input bg-background px-3 text-sm"
                  >
                    {DAYS.map((d, idx) => (
                      <option key={d} value={idx}>{d}</option>
                    ))}
                  </select>
                  <Input
                    type="time"
                    value={slot.start_time}
                    onChange={(e) =>
                      setSlots((prev) =>
                        prev.map((x) => (x.id === slot.id ? { ...x, start_time: e.target.value } : x))
                      )
                    }
                    className="w-32 h-9"
                  />
                  <span className="text-xs text-muted-foreground">to</span>
                  <Input
                    type="time"
                    value={slot.end_time}
                    onChange={(e) =>
                      setSlots((prev) =>
                        prev.map((x) => (x.id === slot.id ? { ...x, end_time: e.target.value } : x))
                      )
                    }
                    className="w-32 h-9"
                  />
                  <button
                    type="button"
                    onClick={() => removeSlot(slot.id)}
                    className="ml-auto text-muted-foreground hover:text-destructive p-1"
                    aria-label="Remove slot"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">Session Duration & Pricing</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5 max-w-xs">
              <Label className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" /> Default Session Duration
              </Label>
              <select
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="w-full h-9 rounded-lg border border-input bg-background px-3 text-sm"
              >
                <option value="30">30 minutes</option>
                <option value="45">45 minutes</option>
                <option value="60">60 minutes</option>
                <option value="90">90 minutes</option>
              </select>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-border">
              <div>
                <Label>Paid mentoring sessions</Label>
                <p className="text-xs text-muted-foreground">
                  Toggle off to offer free community mentoring
                </p>
              </div>
              <Switch checked={isPaid} onCheckedChange={setIsPaid} />
            </div>
            {isPaid && (
              <div className="space-y-1.5 max-w-xs">
                <Label>Hourly Rate (₹)</Label>
                <Input type="number" min={0} value={rate} onChange={(e) => setRate(e.target.value)} />
                <p className="text-[11px] text-muted-foreground">
                  Displayed transparently to students; no in-app payment gateway is required.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {bookedSlots.length > 0 && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Currently Reserved Dates (Conflict Protected)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {bookedSlots.map((b) => (
                <div key={b.id} className="flex items-center justify-between text-xs p-2.5 rounded-lg bg-muted/40">
                  <span className="font-medium text-navy-900">
                    {b.session_date} · {b.start_time} – {b.end_time} ({b.student_name})
                  </span>
                  <Badge variant={b.status === "Accepted" ? "green" : "amber"}>{b.status}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        <div className="flex items-center gap-3">
          <Button variant="navy" onClick={handleSave} disabled={saving}>
            <Save className="w-4 h-4 mr-1.5" /> {saving ? "Saving…" : "Save Changes"}
          </Button>
          {saved && (
            <span className="text-xs text-green-600 flex items-center gap-1 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" /> Saved
            </span>
          )}
        </div>
      </div>
    </MentorShell>
  )
}
