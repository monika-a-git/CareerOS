import React, { useState } from "react"
import { useNavigate } from "react-router-dom"
import { Compass, ArrowRight, ArrowLeft, CheckCircle2, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Progress } from "@/components/ui/progress"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"
import { useAuth } from "@/contexts/AuthContext"
import { supabase } from "@/lib/supabase"

const TOTAL_STEPS = 4

const INDUSTRIES = [
  "Technology", "Finance & FinTech", "Healthcare", "E-Commerce", "EdTech",
  "Gaming", "Consulting", "Startups", "Manufacturing", "Media",
]

const EXPERTISE_AREAS = [
  "Software Engineering", "Data Science", "Machine Learning", "Product Management",
  "UI/UX Design", "Cybersecurity", "Cloud Architecture", "DevOps", "Mobile Development",
  "System Design", "Frontend", "Backend", "Full Stack", "Data Engineering",
  "Leadership & Career Growth", "Interview Prep", "Resume & Portfolio",
]

const MENTORING_TOPICS = [
  "Career Guidance", "Interview Prep", "Resume Review", "Technical Deep-dives",
  "1:1 Coaching", "Project Reviews", "Networking", "Startup Advice", "Research Guidance",
]

const TARGET_STUDENTS = [
  "1st/2nd Year Students", "3rd/4th Year Students", "Recent Graduates",
  "Career Switchers", "Post-grads", "Anyone motivated",
]

const LANGUAGES = ["English", "Hindi", "Tamil", "Telugu", "Kannada", "Marathi", "Bengali", "Gujarati"]

function ChipSelect({ options, selected, onChange, maxSelect }: {
  options: string[]; selected: string[]; onChange: (v: string[]) => void; maxSelect?: number
}) {
  const toggle = (val: string) => {
    if (selected.includes(val)) onChange(selected.filter(v => v !== val))
    else if (!maxSelect || selected.length < maxSelect) onChange([...selected, val])
  }
  return (
    <div className="flex flex-wrap gap-2">
      {options.map(opt => (
        <button key={opt} type="button" onClick={() => toggle(opt)}
          className={cn(
            "px-3 py-1.5 rounded-full text-xs font-medium border transition-all",
            selected.includes(opt) ? "bg-navy-900 text-white border-navy-900" : "bg-background border-border text-muted-foreground hover:border-navy-400"
          )}>
          {opt}
        </button>
      ))}
    </div>
  )
}

export default function MentorOnboarding() {
  const { user, profile, refreshProfile } = useAuth()
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [saving, setSaving] = useState(false)

  const [professionalInfo, setProfessionalInfo] = useState({
    headline: "", current_role: "", company: "", industry: "", years_experience: "", bio: ""
  })
  const [expertise, setExpertise] = useState({
    areas: [] as string[], topics: [] as string[], target_students: [] as string[]
  })
  const [links, setLinks] = useState({ linkedin_url: "", github_url: "", portfolio_url: "" })
  const [sessionInfo, setSessionInfo] = useState({
    is_paid: false, hourly_rate: "", session_duration: "60", languages: [] as string[]
  })

  async function saveAndContinue() {
    if (step < TOTAL_STEPS) {
      setStep(s => s + 1)
      return
    }
    const userId = profile?.id ?? user?.id
    if (!userId) return
    setSaving(true)
    try {
      if (step === TOTAL_STEPS) {
        await supabase.from("mentor_profiles").upsert({
          profile_id: userId,
          ...professionalInfo,
          years_experience: parseInt(professionalInfo.years_experience) || null,
          ...links,
          is_paid: sessionInfo.is_paid,
          hourly_rate: sessionInfo.is_paid ? parseFloat(sessionInfo.hourly_rate) || null : null,
          session_duration: parseInt(sessionInfo.session_duration) || 60,
          languages: sessionInfo.languages,
          target_students: expertise.target_students,
          onboarding_step: 4,
        }, { onConflict: "profile_id" })

        await supabase.from("profiles").update({ onboarding_completed: true }).eq("id", userId)
        await refreshProfile()
        navigate("/mentor")
      }
    } finally {
      setSaving(false)
    }
  }

  const stepTitles = ["Professional Info", "Expertise & Topics", "Links & Portfolio", "Session Setup"]

  return (
    <div className="min-h-screen bg-background">
      <div className="border-b border-border bg-card px-4 py-4">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-navy-900 flex items-center justify-center">
              <Compass className="w-3.5 h-3.5 text-white" />
            </div>
            <span className="font-display font-bold text-navy-900">CareerOS · Mentor</span>
          </div>
          <span className="text-xs text-muted-foreground">Step {step} of {TOTAL_STEPS}</span>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-8">
        <div className="mb-8">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-lg font-display font-semibold text-navy-900">{stepTitles[step - 1]}</h2>
            <span className="text-xs text-muted-foreground">{Math.round((step / TOTAL_STEPS) * 100)}%</span>
          </div>
          <Progress value={(step / TOTAL_STEPS) * 100} className="[&>div]:bg-navy-900" />
        </div>

        <Card>
          <CardContent className="p-6 space-y-5">
            {/* STEP 1 */}
            {step === 1 && (
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">Tell us about your professional background.</p>
                <div className="space-y-1.5">
                  <Label>Professional headline</Label>
                  <Input placeholder="e.g. Senior ML Engineer @ Google | 8 yrs exp"
                    value={professionalInfo.headline}
                    onChange={e => setProfessionalInfo(p => ({ ...p, headline: e.target.value }))} />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>Current role / title</Label>
                    <Input placeholder="e.g. Senior Software Engineer"
                      value={professionalInfo.current_role}
                      onChange={e => setProfessionalInfo(p => ({ ...p, current_role: e.target.value }))} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Company</Label>
                    <Input placeholder="e.g. Google, Flipkart, Infosys"
                      value={professionalInfo.company}
                      onChange={e => setProfessionalInfo(p => ({ ...p, company: e.target.value }))} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Industry</Label>
                    <Select value={professionalInfo.industry} onValueChange={v => setProfessionalInfo(p => ({ ...p, industry: v }))}>
                      <SelectTrigger><SelectValue placeholder="Select industry" /></SelectTrigger>
                      <SelectContent>
                        {INDUSTRIES.map(i => <SelectItem key={i} value={i}>{i}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Years of experience</Label>
                    <Input type="number" placeholder="e.g. 7"
                      value={professionalInfo.years_experience}
                      onChange={e => setProfessionalInfo(p => ({ ...p, years_experience: e.target.value }))} />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>Bio / About you as a mentor</Label>
                  <Textarea placeholder="Share your journey, what you're passionate about, and how you like to mentor..."
                    value={professionalInfo.bio}
                    onChange={e => setProfessionalInfo(p => ({ ...p, bio: e.target.value }))} rows={4} />
                </div>
              </div>
            )}

            {/* STEP 2 */}
            {step === 2 && (
              <div className="space-y-5">
                <p className="text-sm text-muted-foreground">Tell us what you can help students with.</p>
                <div className="space-y-2">
                  <Label>Areas of expertise</Label>
                  <ChipSelect options={EXPERTISE_AREAS} selected={expertise.areas} onChange={v => setExpertise(e => ({ ...e, areas: v }))} />
                </div>
                <div className="space-y-2">
                  <Label>Mentoring topics</Label>
                  <ChipSelect options={MENTORING_TOPICS} selected={expertise.topics} onChange={v => setExpertise(e => ({ ...e, topics: v }))} />
                </div>
                <div className="space-y-2">
                  <Label>Who do you want to mentor?</Label>
                  <ChipSelect options={TARGET_STUDENTS} selected={expertise.target_students} onChange={v => setExpertise(e => ({ ...e, target_students: v }))} />
                </div>
              </div>
            )}

            {/* STEP 3 */}
            {step === 3 && (
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">Add your professional links.</p>
                <div className="space-y-1.5">
                  <Label>LinkedIn URL</Label>
                  <Input placeholder="https://linkedin.com/in/yourprofile"
                    value={links.linkedin_url} onChange={e => setLinks(l => ({ ...l, linkedin_url: e.target.value }))} />
                </div>
                <div className="space-y-1.5">
                  <Label>GitHub URL</Label>
                  <Input placeholder="https://github.com/yourusername"
                    value={links.github_url} onChange={e => setLinks(l => ({ ...l, github_url: e.target.value }))} />
                </div>
                <div className="space-y-1.5">
                  <Label>Portfolio / Website</Label>
                  <Input placeholder="https://yoursite.com"
                    value={links.portfolio_url} onChange={e => setLinks(l => ({ ...l, portfolio_url: e.target.value }))} />
                </div>
              </div>
            )}

            {/* STEP 4 */}
            {step === 4 && (
              <div className="space-y-5">
                <p className="text-sm text-muted-foreground">Configure your mentoring sessions.</p>

                <div className="space-y-1.5">
                  <Label>Session duration</Label>
                  <Select value={sessionInfo.session_duration} onValueChange={v => setSessionInfo(s => ({ ...s, session_duration: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {["30", "45", "60", "90"].map(d => <SelectItem key={d} value={d}>{d} minutes</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
                  <div>
                    <p className="text-sm font-medium">Paid mentoring</p>
                    <p className="text-xs text-muted-foreground">Charge students for your sessions</p>
                  </div>
                  <Switch checked={sessionInfo.is_paid} onCheckedChange={v => setSessionInfo(s => ({ ...s, is_paid: v }))} />
                </div>

                {sessionInfo.is_paid && (
                  <div className="space-y-1.5">
                    <Label>Hourly rate (₹)</Label>
                    <Input type="number" placeholder="e.g. 1500"
                      value={sessionInfo.hourly_rate}
                      onChange={e => setSessionInfo(s => ({ ...s, hourly_rate: e.target.value }))} />
                  </div>
                )}

                <div className="space-y-2">
                  <Label>Languages you mentor in</Label>
                  <ChipSelect options={LANGUAGES} selected={sessionInfo.languages}
                    onChange={v => setSessionInfo(s => ({ ...s, languages: v }))} />
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex items-center justify-between mt-6">
          <Button variant="outline" onClick={() => setStep(s => Math.max(1, s - 1))} disabled={step === 1}>
            <ArrowLeft className="w-4 h-4 mr-1.5" /> Back
          </Button>
          <Button variant="navy" onClick={saveAndContinue} disabled={saving} className="min-w-32">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> :
              step === TOTAL_STEPS ? <>Complete Setup <CheckCircle2 className="w-4 h-4 ml-1.5" /></> :
              <>Next <ArrowRight className="w-4 h-4 ml-1.5" /></>}
          </Button>
        </div>

        <p className="text-center text-xs text-muted-foreground mt-4">
          You can update your availability and pricing anytime from your dashboard
        </p>
      </div>
    </div>
  )
}

