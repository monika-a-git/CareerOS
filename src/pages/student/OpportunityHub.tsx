import React, { useEffect, useMemo, useState } from "react"
import {
  Briefcase,
  Search,
  MapPin,
  Clock,
  ExternalLink,
  BookmarkPlus,
  BookmarkCheck,
  CheckCircle2,
  Calendar,
  Layers,
  FileText,
  Building,
  Check,
  Filter,
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import StudentShell from "@/components/layouts/StudentShell"
import { useAuth } from "@/contexts/AuthContext"
import { cn } from "@/lib/utils"
import {
  CATALOG_OPPORTUNITIES,
  fetchApplications,
  getSavedOpportunityIds,
  submitApplication,
  toggleSaveOpportunity,
  updateApplicationStatus,
  type OpportunityItem,
  type StudentApplication,
} from "@/services/opportunityService"

export default function OpportunityHub() {
  const { user } = useAuth()
  const studentId = user?.id ?? "demo-student-001"

  const [activeTab, setActiveTab] = useState<"discover" | "applications" | "saved">("discover")
  const [opportunities, setOpportunities] = useState<OpportunityItem[]>(CATALOG_OPPORTUNITIES)
  const [applications, setApplications] = useState<StudentApplication[]>([])
  const [savedIds, setSavedIds] = useState<string[]>([])
  const [search, setSearch] = useState("")
  const [typeFilter, setTypeFilter] = useState<"all" | "Internship" | "Full-time">("all")
  const [remoteOnly, setRemoteOnly] = useState(false)

  // Apply Modal State
  const [applyingOpp, setApplyingOpp] = useState<OpportunityItem | null>(null)
  const [applyNotes, setApplyNotes] = useState("")
  const [appliedToast, setAppliedToast] = useState<string | null>(null)

  // Edit App State
  const [editingApp, setEditingApp] = useState<StudentApplication | null>(null)
  const [editStatus, setEditStatus] = useState<StudentApplication["status"]>("Applied")
  const [editNotes, setEditNotes] = useState("")
  const [interviewDate, setInterviewDate] = useState("")
  const [interviewRound, setInterviewRound] = useState("")

  async function loadData() {
    const apps = await fetchApplications(studentId)
    setApplications(apps)
    setSavedIds(getSavedOpportunityIds())
  }

  useEffect(() => {
    loadData()
  }, [studentId])

  const appliedMap = useMemo(() => {
    const map = new Map<string, StudentApplication>()
    applications.forEach((a) => map.set(a.opportunity_id, a))
    return map
  }, [applications])

  const filtered = useMemo(() => {
    let list = opportunities
    if (activeTab === "saved") {
      list = list.filter((o) => savedIds.includes(o.id))
    }

    return list.filter((o) => {
      const q = search.trim().toLowerCase()
      const matchSearch =
        !q ||
        o.title.toLowerCase().includes(q) ||
        o.company.toLowerCase().includes(q) ||
        o.skills.some((s) => s.toLowerCase().includes(q))
      const matchType = typeFilter === "all" || o.type === typeFilter
      const matchRemote = !remoteOnly || o.remote
      return matchSearch && matchType && matchRemote
    })
  }, [opportunities, search, typeFilter, remoteOnly, activeTab, savedIds])

  function handleToggleSave(id: string) {
    const updated = toggleSaveOpportunity(id)
    setSavedIds(updated)
  }

  function handleOpenApply(opp: OpportunityItem) {
    setApplyingOpp(opp)
    setApplyNotes("")
  }

  async function handleConfirmApply(e: React.FormEvent) {
    e.preventDefault()
    if (!applyingOpp) return

    // Open link in new tab
    if (applyingOpp.apply_url) {
      window.open(applyingOpp.apply_url, "_blank", "noopener,noreferrer")
    }

    // Record application in tracker
    await submitApplication({
      opportunity: applyingOpp,
      student_id: studentId,
      notes: applyNotes.trim() || undefined,
    })

    await loadData()
    setAppliedToast(`Application for ${applyingOpp.title} at ${applyingOpp.company} added to your tracker!`)
    setTimeout(() => setAppliedToast(null), 4000)
    setApplyingOpp(null)
  }

  async function handleUpdateApp(e: React.FormEvent) {
    e.preventDefault()
    if (!editingApp) return

    await updateApplicationStatus(editingApp.id, {
      status: editStatus,
      notes: editNotes,
      interview_details: interviewDate ? { date: interviewDate, round: interviewRound } : null,
    })

    await loadData()
    setEditingApp(null)
  }

  return (
    <StudentShell title="Opportunity Hub">
      <div className="p-4 md:p-6 space-y-6 max-w-5xl mx-auto">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Briefcase className="w-5 h-5 text-blue-600" />
              <h2 className="text-xl font-display font-bold text-navy-900">Opportunity Hub</h2>
            </div>
            <p className="text-sm text-muted-foreground">
              Discover curated tech roles, apply with external links, and track your active application pipeline
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant={activeTab === "discover" ? "default" : "outline"}
              onClick={() => setActiveTab("discover")}
            >
              Discover
            </Button>
            <Button
              size="sm"
              variant={activeTab === "applications" ? "default" : "outline"}
              onClick={() => setActiveTab("applications")}
            >
              My Applications ({applications.length})
            </Button>
            <Button
              size="sm"
              variant={activeTab === "saved" ? "default" : "outline"}
              onClick={() => setActiveTab("saved")}
            >
              Saved ({savedIds.length})
            </Button>
          </div>
        </div>

        {appliedToast && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-green-50 border border-green-200 text-xs text-green-900">
            <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" />
            <span>{appliedToast}</span>
          </div>
        )}

        {/* Search & Filters */}
        {activeTab !== "applications" && (
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search by role title, company, or key skill..."
                className="pl-9 text-xs"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="flex gap-2 flex-wrap items-center">
              {(["all", "Internship", "Full-time"] as const).map((f) => (
                <Button
                  key={f}
                  size="sm"
                  variant={typeFilter === f ? "default" : "outline"}
                  onClick={() => setTypeFilter(f)}
                  className="capitalize text-xs"
                >
                  {f === "all" ? "All Types" : f}
                </Button>
              ))}
              <Button
                size="sm"
                variant={remoteOnly ? "navy" : "outline"}
                onClick={() => setRemoteOnly((v) => !v)}
                className="text-xs"
              >
                Remote Only
              </Button>
            </div>
          </div>
        )}

        {/* Discover / Saved Listings */}
        {activeTab !== "applications" && (
          <div className="space-y-3">
            {filtered.length === 0 ? (
              <Card>
                <CardContent className="p-12 text-center text-muted-foreground text-sm">
                  No opportunities found matching your criteria.
                </CardContent>
              </Card>
            ) : (
              filtered.map((opp) => {
                const applied = appliedMap.get(opp.id)
                const isSaved = savedIds.includes(opp.id)

                return (
                  <Card key={opp.id} className="hover:shadow-md transition-all hover:-translate-y-0.5 duration-200">
                    <CardContent className="p-5">
                      <div className="flex items-start gap-4">
                        <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center text-sm font-bold text-primary shrink-0">
                          {opp.company[0]}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2 flex-wrap">
                            <div>
                              <h3 className="font-semibold text-navy-900 text-sm">{opp.title}</h3>
                              <p className="text-xs text-muted-foreground font-medium">{opp.company}</p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              {applied && (
                                <Badge variant="green" className="text-[10px]">
                                  Applied ({applied.status})
                                </Badge>
                              )}
                              <Badge variant={opp.type === "Internship" ? "violet" : "navy"} className="text-[10px]">
                                {opp.type}
                              </Badge>
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-3 mt-2 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5" /> {opp.location}
                              {opp.remote && <Badge variant="secondary" className="text-[10px] ml-1">Remote</Badge>}
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5" /> {opp.duration}
                            </span>
                            <span className="font-medium text-navy-800">{opp.stipend}</span>
                          </div>

                          <p className="text-xs text-muted-foreground mt-2 leading-relaxed">
                            {opp.description}
                          </p>

                          <div className="flex flex-wrap gap-1.5 mt-2.5">
                            {opp.skills.map((s) => (
                              <Badge key={s} variant="secondary" className="text-[10px]">
                                {s}
                              </Badge>
                            ))}
                          </div>

                          <div className="flex items-center justify-between mt-3 pt-3 border-t border-border/60">
                            <div className="text-xs text-muted-foreground">
                              <span className="text-destructive font-medium">Deadline: {opp.deadline}</span>
                              <span className="ml-2">· Posted {opp.posted}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleToggleSave(opp.id)}
                                className={cn(
                                  "p-1.5 rounded-lg border transition-colors",
                                  isSaved ? "text-primary border-primary bg-primary/10" : "text-muted-foreground border-border hover:bg-muted"
                                )}
                                aria-label="Save Opportunity"
                              >
                                {isSaved ? <BookmarkCheck className="w-4 h-4" /> : <BookmarkPlus className="w-4 h-4" />}
                              </button>
                              <Button
                                size="sm"
                                className="h-8 text-xs gap-1.5"
                                onClick={() => handleOpenApply(opp)}
                              >
                                {applied ? "Applied Again / Track" : "Apply & Track"} <ExternalLink className="w-3 h-3" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )
              })
            )}
          </div>
        )}

        {/* My Applications Tab */}
        {activeTab === "applications" && (
          <div className="space-y-4">
            {applications.length === 0 ? (
              <Card>
                <CardContent className="p-12 text-center text-muted-foreground text-sm space-y-2">
                  <Briefcase className="w-10 h-10 mx-auto text-muted-foreground/40" />
                  <p className="font-semibold text-navy-900">No applications tracked yet</p>
                  <p className="text-xs">
                    Browse open roles and click "Apply & Track" to keep track of interviews and notes.
                  </p>
                </CardContent>
              </Card>
            ) : (
              applications.map((app) => (
                <Card key={app.id}>
                  <CardContent className="p-5 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-semibold text-base text-navy-900">{app.opportunity_title}</h3>
                          <Badge
                            variant={
                              app.status === "Offered"
                                ? "green"
                                : app.status === "Interviewing"
                                ? "violet"
                                : app.status === "Rejected"
                                ? "destructive"
                                : "secondary"
                            }
                          >
                            {app.status}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {app.company} · Applied on {app.applied_date} · Target Deadline: {app.deadline}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 text-xs shrink-0"
                        onClick={() => {
                          setEditingApp(app)
                          setEditStatus(app.status)
                          setEditNotes(app.notes || "")
                          setInterviewDate(app.interview_details?.date || "")
                          setInterviewRound(app.interview_details?.round || "")
                        }}
                      >
                        Update Status & Notes
                      </Button>
                    </div>

                    {app.notes && (
                      <div className="p-3 rounded-lg bg-muted/40 text-xs text-navy-900 space-y-0.5">
                        <span className="font-semibold text-muted-foreground">Application Notes:</span>
                        <p>{app.notes}</p>
                      </div>
                    )}

                    {app.interview_details && (
                      <div className="p-3 rounded-lg bg-violet-50 text-xs text-violet-900 space-y-1">
                        <span className="font-semibold flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" /> Upcoming Interview Scheduled
                        </span>
                        <p>
                          Date: {app.interview_details.date} {app.interview_details.round && `· Round: ${app.interview_details.round}`}
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        )}
      </div>

      {/* Apply Confirmation Modal */}
      {applyingOpp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/60 backdrop-blur-xs">
          <div className="bg-card border border-border rounded-2xl shadow-xl w-full max-w-lg overflow-hidden">
            <div className="p-5 border-b border-border flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-navy-900">
                Apply to {applyingOpp.company}
              </h3>
              <Button size="sm" variant="ghost" onClick={() => setApplyingOpp(null)}>
                Cancel
              </Button>
            </div>
            <form onSubmit={handleConfirmApply} className="p-5 space-y-4">
              <div className="space-y-1">
                <span className="text-xs font-semibold text-navy-900">{applyingOpp.title}</span>
                <p className="text-xs text-muted-foreground">
                  Clicking "Proceed to Apply" will open the official company career portal in a new tab and automatically record this application in your CareerOS tracker.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold">Application Notes (Optional)</label>
                <Textarea
                  placeholder="e.g. Applied with version 2 resume, referred by Ravi Kapoor..."
                  rows={3}
                  value={applyNotes}
                  onChange={(e) => setApplyNotes(e.target.value)}
                  className="text-xs"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                <Button type="button" variant="outline" onClick={() => setApplyingOpp(null)}>
                  Close
                </Button>
                <Button type="submit">
                  Proceed to Apply & Record <ExternalLink className="w-3.5 h-3.5 ml-1" />
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Application Status Modal */}
      {editingApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/60 backdrop-blur-xs">
          <div className="bg-card border border-border rounded-2xl shadow-xl w-full max-w-lg overflow-hidden">
            <div className="p-5 border-b border-border flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-navy-900">
                Update Application: {editingApp.opportunity_title}
              </h3>
              <Button size="sm" variant="ghost" onClick={() => setEditingApp(null)}>
                Cancel
              </Button>
            </div>
            <form onSubmit={handleUpdateApp} className="p-5 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold">Application Status</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as StudentApplication["status"])}
                  className="w-full h-9 rounded-lg border border-input bg-background px-3 text-xs"
                >
                  <option value="Applied">Applied</option>
                  <option value="Under Review">Under Review</option>
                  <option value="Interviewing">Interviewing</option>
                  <option value="Offered">Offered</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold">Interview Date (Optional)</label>
                  <Input
                    type="date"
                    value={interviewDate}
                    onChange={(e) => setInterviewDate(e.target.value)}
                    className="h-9 text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold">Interview Round (Optional)</label>
                  <Input
                    placeholder="e.g. Technical Round 1"
                    value={interviewRound}
                    onChange={(e) => setInterviewRound(e.target.value)}
                    className="h-9 text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold">Notes & Next Steps</label>
                <Textarea
                  rows={3}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="text-xs"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                <Button type="button" variant="outline" onClick={() => setEditingApp(null)}>
                  Cancel
                </Button>
                <Button type="submit">Save Updates</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </StudentShell>
  )
}
