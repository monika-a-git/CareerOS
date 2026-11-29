import React, { useEffect, useMemo, useState } from "react"
import {
  Edit3,
  Link2,
  Code2,
  Globe,
  Star,
  Clock,
  Save,
  CheckCircle2,
  X,
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Progress } from "@/components/ui/progress"
import MentorShell from "@/components/layouts/MentorShell"
import { useAuth } from "@/contexts/AuthContext"
import { getInitials } from "@/lib/utils"
import {
  calculateMentorProfileCompletion,
  fetchMentorById,
  MENTOR_TYPE_LABELS,
  upsertMentorProfile,
  type MentorDirectoryItem,
  type MentorType,
} from "@/services/mentorService"

function splitCsv(val: string): string[] {
  return val
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
}

export default function MentorProfilePage() {
  const { user, profile } = useAuth()
  const mentorId = user?.id ?? "demo-mentor-001"

  const [mentor, setMentor] = useState<MentorDirectoryItem | null>(null)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [savedToast, setSavedToast] = useState(false)

  const [form, setForm] = useState({
    full_name: "",
    mentor_type: "ai_engineer" as MentorType,
    headline: "",
    current_role: "",
    company: "",
    industry: "",
    years_experience: "0",
    education: "",
    bio: "",
    linkedin_url: "",
    github_url: "",
    portfolio_url: "",
    expertise: "",
    technologies: "",
    mentoring_topics: "",
    career_paths: "",
    languages: "",
    target_students: "",
  })

  async function loadProfile() {
    const m = await fetchMentorById(mentorId)
    if (m) {
      setMentor(m)
      setForm({
        full_name: m.full_name,
        mentor_type: m.mentor_type,
        headline: m.headline,
        current_role: m.current_role,
        company: m.company,
        industry: m.industry,
        years_experience: String(m.years_experience ?? 0),
        education: m.education,
        bio: m.bio,
        linkedin_url: m.linkedin_url ?? "",
        github_url: m.github_url ?? "",
        portfolio_url: m.portfolio_url ?? "",
        expertise: m.expertise.join(", "),
        technologies: m.technologies.join(", "),
        mentoring_topics: m.mentoring_topics.join(", "),
        career_paths: m.career_paths.join(", "),
        languages: m.languages.join(", "),
        target_students: m.target_students.join(", "),
      })
    }
  }

  useEffect(() => {
    loadProfile()
  }, [mentorId])

  const completion = useMemo(() => {
    if (!mentor) return { percent: 0, missing: [] as string[] }
    return calculateMentorProfileCompletion(mentor)
  }, [mentor])

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    await upsertMentorProfile(mentorId, {
      full_name: form.full_name.trim() || profile?.full_name || "Mentor",
      mentor_type: form.mentor_type,
      headline: form.headline.trim(),
      current_role: form.current_role.trim(),
      company: form.company.trim(),
      industry: form.industry.trim(),
      years_experience: parseInt(form.years_experience, 10) || 0,
      education: form.education.trim(),
      bio: form.bio.trim(),
      linkedin_url: form.linkedin_url.trim() || null,
      github_url: form.github_url.trim() || null,
      portfolio_url: form.portfolio_url.trim() || null,
      expertise: splitCsv(form.expertise),
      technologies: splitCsv(form.technologies),
      mentoring_topics: splitCsv(form.mentoring_topics),
      career_paths: splitCsv(form.career_paths),
      languages: splitCsv(form.languages),
      target_students: splitCsv(form.target_students),
    })
    await loadProfile()
    setSaving(false)
    setEditing(false)
    setSavedToast(true)
    setTimeout(() => setSavedToast(false), 2500)
  }

  if (!mentor) {
    return (
      <MentorShell title="My Profile">
        <div className="p-6 max-w-4xl mx-auto">
          <div className="h-44 rounded-2xl bg-muted animate-pulse" />
        </div>
      </MentorShell>
    )
  }

  return (
    <MentorShell title="My Profile">
      <div className="p-4 md:p-6 space-y-6 max-w-4xl mx-auto">
        {savedToast && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-green-50 border border-green-200 text-xs text-green-900">
            <CheckCircle2 className="w-4 h-4 text-green-600" /> Profile updated and persisted.
          </div>
        )}

        {editing ? (
          <Card>
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <CardTitle className="text-base font-display font-bold text-navy-900">
                Edit Mentor Profile
              </CardTitle>
              <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>
                <X className="w-4 h-4 mr-1" /> Cancel
              </Button>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSave} className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Full Name</Label>
                    <Input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Mentor Category</Label>
                    <select
                      value={form.mentor_type}
                      onChange={(e) => setForm({ ...form, mentor_type: e.target.value as MentorType })}
                      className="w-full h-9 rounded-lg border border-input bg-background px-3 text-sm"
                    >
                      {(Object.keys(MENTOR_TYPE_LABELS) as MentorType[]).map((t) => (
                        <option key={t} value={t}>{MENTOR_TYPE_LABELS[t]}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label className="text-xs">Headline</Label>
                    <Input value={form.headline} onChange={(e) => setForm({ ...form, headline: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Current Role</Label>
                    <Input value={form.current_role} onChange={(e) => setForm({ ...form, current_role: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Company / University</Label>
                    <Input value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Domain / Industry</Label>
                    <Input value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Years of Experience</Label>
                    <Input type="number" min={0} value={form.years_experience} onChange={(e) => setForm({ ...form, years_experience: e.target.value })} />
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label className="text-xs">Education</Label>
                    <Input value={form.education} onChange={(e) => setForm({ ...form, education: e.target.value })} />
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label className="text-xs">Bio</Label>
                    <Textarea rows={3} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label className="text-xs">Expertise (comma-separated)</Label>
                    <Input value={form.expertise} onChange={(e) => setForm({ ...form, expertise: e.target.value })} />
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label className="text-xs">Technologies (comma-separated)</Label>
                    <Input value={form.technologies} onChange={(e) => setForm({ ...form, technologies: e.target.value })} />
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label className="text-xs">Career Paths Supported (comma-separated)</Label>
                    <Input value={form.career_paths} onChange={(e) => setForm({ ...form, career_paths: e.target.value })} />
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label className="text-xs">Mentoring Topics (comma-separated)</Label>
                    <Input value={form.mentoring_topics} onChange={(e) => setForm({ ...form, mentoring_topics: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">LinkedIn URL</Label>
                    <Input value={form.linkedin_url} onChange={(e) => setForm({ ...form, linkedin_url: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">GitHub URL</Label>
                    <Input value={form.github_url} onChange={(e) => setForm({ ...form, github_url: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Portfolio URL</Label>
                    <Input value={form.portfolio_url} onChange={(e) => setForm({ ...form, portfolio_url: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Languages (comma-separated)</Label>
                    <Input value={form.languages} onChange={(e) => setForm({ ...form, languages: e.target.value })} />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <Button type="button" variant="outline" onClick={() => setEditing(false)}>Cancel</Button>
                  <Button type="submit" variant="navy" disabled={saving}>
                    <Save className="w-4 h-4 mr-1.5" /> {saving ? "Saving…" : "Save Profile"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        ) : (
          <>
            <Card>
              <CardContent className="p-6">
                <div className="flex items-start gap-5 flex-wrap">
                  <Avatar className="w-16 h-16">
                    <AvatarImage src={mentor.avatar_url ?? ""} />
                    <AvatarFallback className="text-xl font-bold bg-navy-100 text-navy-700">
                      {getInitials(mentor.full_name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-3 flex-wrap">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h2 className="text-xl font-display font-bold text-navy-900">{mentor.full_name}</h2>
                          <Badge variant="violet" className="text-xs">
                            {MENTOR_TYPE_LABELS[mentor.mentor_type]}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {mentor.current_role} @ {mentor.company} · {mentor.years_experience}y exp
                        </p>
                        {mentor.education && (
                          <p className="text-xs text-muted-foreground mt-0.5">{mentor.education}</p>
                        )}
                        <div className="flex items-center gap-1.5 mt-1.5">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          <span className="text-sm font-medium">
                            {mentor.rating_avg !== null ? mentor.rating_avg : "New"}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            ({mentor.review_count} review{mentor.review_count === 1 ? "" : "s"})
                          </span>
                        </div>
                      </div>
                      <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
                        <Edit3 className="w-3.5 h-3.5 mr-1.5" /> Edit Profile
                      </Button>
                    </div>
                    <p className="text-sm text-muted-foreground mt-3 leading-relaxed">{mentor.bio}</p>
                    <div className="flex gap-3 mt-3">
                      {mentor.linkedin_url && (
                        <a href={mentor.linkedin_url} target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-foreground transition-colors" aria-label="LinkedIn">
                          <Link2 className="w-4 h-4" />
                        </a>
                      )}
                      {mentor.github_url && (
                        <a href={mentor.github_url} target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-foreground transition-colors" aria-label="GitHub">
                          <Code2 className="w-4 h-4" />
                        </a>
                      )}
                      {mentor.portfolio_url && (
                        <a href={mentor.portfolio_url} target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-foreground transition-colors" aria-label="Portfolio">
                          <Globe className="w-4 h-4" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-5 border-t border-border">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-navy-900">Profile completeness</span>
                    <span className="text-sm font-bold text-navy-900">{completion.percent}%</span>
                  </div>
                  <Progress value={completion.percent} className="[&>div]:bg-navy-900" />
                  {completion.missing.length > 0 && (
                    <p className="text-xs text-muted-foreground mt-1.5">
                      Add to reach 100%: {completion.missing.join(", ")}
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>

            <div className="grid md:grid-cols-2 gap-5">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-semibold">Session Info</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                    <span className="text-sm text-navy-800">Session type</span>
                    {mentor.is_paid ? (
                      <span className="text-sm font-semibold">₹{mentor.hourly_rate?.toLocaleString()}/hr</span>
                    ) : (
                      <Badge variant="green">Free</Badge>
                    )}
                  </div>
                  <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                    <span className="text-sm text-navy-800">Duration</span>
                    <span className="text-sm font-medium flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> {mentor.session_duration} min
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                    <span className="text-sm text-navy-800">Languages</span>
                    <span className="text-sm font-medium">{mentor.languages.join(", ")}</span>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-semibold">Expertise & Technologies</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex flex-wrap gap-1.5">
                    {mentor.expertise.map((t) => (
                      <Badge key={t} variant="outline" className="text-xs">{t}</Badge>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {mentor.technologies.map((t) => (
                      <Badge key={t} variant="secondary" className="text-xs">{t}</Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card className="md:col-span-2">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-semibold">Career Paths & Target Students</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-1.5">
                  {mentor.career_paths.map((cp) => (
                    <Badge key={cp} variant="navy" className="text-xs">{cp}</Badge>
                  ))}
                  {mentor.target_students.map((t) => (
                    <Badge key={t} variant="outline" className="text-xs">{t}</Badge>
                  ))}
                </CardContent>
              </Card>
            </div>
          </>
        )}
      </div>
    </MentorShell>
  )
}
