import React, { useState } from "react"
import { useNavigate } from "react-router-dom"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Compass, ArrowRight, ArrowLeft, CheckCircle2, Loader2, Plus, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Progress } from "@/components/ui/progress"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { useAuth } from "@/contexts/AuthContext"
import { supabase, DEMO_MODE } from "@/lib/supabase"

const TOTAL_STEPS = 5

const CAREER_DOMAINS = [
  "Software Engineering", "Data Science & AI/ML", "Product Management",
  "UI/UX Design", "Cybersecurity", "Cloud & DevOps", "Business Analytics",
  "Finance & FinTech", "Marketing & Growth", "Operations", "Research",
]

const TARGET_ROLES = [
  "AI/ML Engineer", "Data Analyst", "Data Scientist", "Software Developer",
  "Frontend Developer", "Backend Developer", "Full Stack Developer",
  "Cybersecurity Analyst", "Cloud Engineer", "UI/UX Designer",
  "Product Manager", "DevOps Engineer", "Business Analyst", "Other",
]

const INDUSTRIES = [
  "Technology", "Finance & Banking", "Healthcare", "E-Commerce", "EdTech",
  "Gaming", "Media & Entertainment", "Consulting", "Government", "Startups",
]

const SKILL_CATEGORIES = {
  "Languages": ["Python", "JavaScript", "TypeScript", "Java", "C++", "C", "Go", "Rust", "SQL", "R", "MATLAB"],
  "Frameworks": ["React", "Node.js", "FastAPI", "Django", "Spring Boot", "Flutter", "Vue.js", "Next.js", "Express"],
  "Tools": ["Git", "Docker", "Kubernetes", "AWS", "GCP", "Azure", "Figma", "Tableau", "PowerBI", "Linux"],
  "AI/ML": ["TensorFlow", "PyTorch", "scikit-learn", "Pandas", "NumPy", "Hugging Face", "LangChain", "OpenCV"],
}

const LEARNING_STYLES = ["Video courses", "Reading docs", "Project-based", "Bootcamps", "Peer learning", "1:1 mentoring"]
const WORK_ENVS = ["Remote", "In-office", "Hybrid", "Flexible"]
const JOB_PREFS = ["Full-time job", "Internship only", "Both", "Freelance / Contract"]

// Chip multi-select component
function ChipSelect({ options, selected, onChange, maxSelect }: {
  options: string[]
  selected: string[]
  onChange: (vals: string[]) => void
  maxSelect?: number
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
            selected.includes(opt)
              ? "bg-primary text-white border-primary"
              : "bg-background border-border text-muted-foreground hover:border-primary/50 hover:text-foreground"
          )}>
          {opt}
        </button>
      ))}
    </div>
  )
}

// Skill level selector
function SkillLevelTag({ skill, level, onChange, onRemove }: {
  skill: string; level: number; onChange: (l: number) => void; onRemove: () => void
}) {
  const levels = ["Beginner", "Intermediate", "Advanced", "Expert"]
  return (
    <div className="flex items-center gap-2 bg-card border border-border rounded-lg px-3 py-2">
      <span className="text-sm font-medium flex-1">{skill}</span>
      <select value={level} onChange={e => onChange(Number(e.target.value))}
        className="text-xs text-muted-foreground bg-transparent border-none outline-none cursor-pointer">
        {levels.map((l, i) => <option key={l} value={i + 1}>{l}</option>)}
      </select>
      <button onClick={onRemove} className="text-muted-foreground hover:text-destructive transition-colors">
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  )
}

export default function StudentOnboarding() {
  const { user, profile, refreshProfile } = useAuth()
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  // Step data
  const [basicInfo, setBasicInfo] = useState({ college: "", degree: "", branch: "", academic_year: "", graduation_year: "" })
  const [careerInterests, setCareerInterests] = useState({ domains: [] as string[], target_roles: [] as string[], industries: [] as string[], goals: "" })
  const [skills, setSkills] = useState<{ name: string; level: number }[]>([])
  const [experience, setExperience] = useState({ github_url: "", linkedin_url: "", portfolio_url: "", bio: "" })
  const [preferences, setPreferences] = useState({ learning_style: "", weekly_hours: "10", career_readiness: "50", work_environment: "", job_preference: "" })

  async function saveAndContinue() {
    setSaveError(null)
    if (step < TOTAL_STEPS) {
      setStep(s => s + 1)
      return
    }

    const userId = profile?.id ?? user?.id
    if (!userId) {
      setSaveError("Session not found. Please sign in again.")
      return
    }

    setSaving(true)
    try {
      if (step === TOTAL_STEPS) {
        const gradYear = parseInt(basicInfo.graduation_year) || null
        const targetCareer = careerInterests.target_roles[0] ?? "AI/ML Engineer"

        if (DEMO_MODE) {
          localStorage.setItem(
            `careeros_student_context_${userId}`,
            JSON.stringify({
              fullName: profile?.full_name ?? "Student",
              college: basicInfo.college || "IIT Bombay",
              degree: basicInfo.degree || "B.Tech",
              branch: basicInfo.branch || "Computer Science",
              academicYear: basicInfo.academic_year || "3rd Year",
              weeklyHours: parseInt(preferences.weekly_hours) || 10,
              learningStyle: preferences.learning_style || "Project-based",
              targetCareer,
              goals: careerInterests.goals,
              domains: careerInterests.domains,
              skills: skills.map((s) => ({ name: s.name, level: s.level, source: "self_reported" })),
              projects: [],
            })
          )
          navigate("/student/career-intelligence")
          return
        }

        // Final save to Supabase
        const { error: spError } = await supabase.from("student_profiles").upsert({
          profile_id: userId,
          ...basicInfo,
          graduation_year: gradYear,
          ...experience,
          learning_style: preferences.learning_style,
          weekly_hours: parseInt(preferences.weekly_hours) || 10,
          career_readiness: parseInt(preferences.career_readiness) || 50,
          work_environment: preferences.work_environment,
          job_preference: preferences.job_preference,
          target_career: targetCareer,
          onboarding_step: 5,
        }, { onConflict: "profile_id" })

        if (spError) {
          setSaveError(`Could not save profile: ${spError.message}`)
          return
        }

        if (skills.length > 0) {
          await supabase.from("profile_skills").upsert(
            skills.map((s) => ({
              profile_id: userId,
              skill_name: s.name,
              level: s.level,
              source: "self_reported" as const,
            })),
            { onConflict: "profile_id,skill_name,source" }
          )
        }

        // Insert career interests
        if (careerInterests.domains.length > 0) {
          await supabase.from("career_interests").upsert({
            profile_id: userId,
            domain: careerInterests.domains.join(", "),
            target_roles: careerInterests.target_roles,
            industries: careerInterests.industries,
            goals: careerInterests.goals,
          }, { onConflict: "profile_id" })
        }

        // Mark onboarding complete
        await supabase.from("profiles").update({ onboarding_completed: true }).eq("id", userId)
        await refreshProfile()
        navigate("/student/career-intelligence")
      } else {
        setStep(s => s + 1)
      }
    } finally {
      setSaving(false)
    }
  }

  const stepTitles = [
    "Basic Information",
    "Career Interests",
    "Skills",
    "Experience & Links",
    "Preferences",
  ]

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b border-border bg-card px-4 py-4">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center">
              <Compass className="w-3.5 h-3.5 text-white" />
            </div>
            <span className="font-display font-bold text-navy-900">CareerOS</span>
          </div>
          <span className="text-xs text-muted-foreground">Step {step} of {TOTAL_STEPS}</span>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-8">
        {/* Progress */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-lg font-display font-semibold text-navy-900">{stepTitles[step - 1]}</h2>
            <span className="text-xs text-muted-foreground">{Math.round((step / TOTAL_STEPS) * 100)}%</span>
          </div>
          <Progress value={(step / TOTAL_STEPS) * 100} />
          <div className="flex justify-between mt-3">
            {stepTitles.map((title, i) => (
              <div key={title} className="flex flex-col items-center gap-1">
                <div className={cn(
                  "w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-all",
                  i + 1 < step ? "bg-primary border-primary text-white" :
                  i + 1 === step ? "border-primary text-primary" : "border-border text-muted-foreground"
                )}>
                  {i + 1 < step ? <CheckCircle2 className="w-3.5 h-3.5" /> : i + 1}
                </div>
                <span className="hidden md:block text-[10px] text-muted-foreground text-center max-w-[60px] leading-tight">{title}</span>
              </div>
            ))}
          </div>
        </div>

        <Card>
          <CardContent className="p-6 space-y-5">
            {/* STEP 1: Basic Info */}
            {step === 1 && (
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">Tell us about yourself and your academic background.</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>College / University</Label>
                    <Input placeholder="e.g. IIT Bombay" value={basicInfo.college}
                      onChange={e => setBasicInfo(b => ({ ...b, college: e.target.value }))} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Degree</Label>
                    <Input placeholder="e.g. B.Tech, M.Sc" value={basicInfo.degree}
                      onChange={e => setBasicInfo(b => ({ ...b, degree: e.target.value }))} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Branch / Major</Label>
                    <Input placeholder="e.g. Computer Science" value={basicInfo.branch}
                      onChange={e => setBasicInfo(b => ({ ...b, branch: e.target.value }))} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Academic Year</Label>
                    <Select value={basicInfo.academic_year} onValueChange={v => setBasicInfo(b => ({ ...b, academic_year: v }))}>
                      <SelectTrigger><SelectValue placeholder="Select year" /></SelectTrigger>
                      <SelectContent>
                        {["1st Year", "2nd Year", "3rd Year", "4th Year", "5th Year", "Post-graduate"].map(y => (
                          <SelectItem key={y} value={y}>{y}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Graduation Year</Label>
                    <Input type="number" placeholder="e.g. 2026" value={basicInfo.graduation_year}
                      onChange={e => setBasicInfo(b => ({ ...b, graduation_year: e.target.value }))} />
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2: Career Interests */}
            {step === 2 && (
              <div className="space-y-5">
                <p className="text-sm text-muted-foreground">Help us understand your career direction and goals.</p>

                <div className="space-y-2">
                  <Label>Career Domains (select all that interest you)</Label>
                  <ChipSelect options={CAREER_DOMAINS} selected={careerInterests.domains}
                    onChange={v => setCareerInterests(c => ({ ...c, domains: v }))} />
                </div>

                <div className="space-y-2">
                  <Label>Target Roles (pick up to 3)</Label>
                  <ChipSelect options={TARGET_ROLES} selected={careerInterests.target_roles} maxSelect={3}
                    onChange={v => setCareerInterests(c => ({ ...c, target_roles: v }))} />
                </div>

                <div className="space-y-2">
                  <Label>Target Industries</Label>
                  <ChipSelect options={INDUSTRIES} selected={careerInterests.industries}
                    onChange={v => setCareerInterests(c => ({ ...c, industries: v }))} />
                </div>

                <div className="space-y-1.5">
                  <Label>Your career goal (in a sentence)</Label>
                  <Textarea placeholder="e.g. I want to become a machine learning engineer at a product company within 2 years."
                    value={careerInterests.goals}
                    onChange={e => setCareerInterests(c => ({ ...c, goals: e.target.value }))}
                    rows={3} />
                </div>
              </div>
            )}

            {/* STEP 3: Skills */}
            {step === 3 && (
              <div className="space-y-5">
                <p className="text-sm text-muted-foreground">Add your technical skills and rate your proficiency.</p>

                {Object.entries(SKILL_CATEGORIES).map(([category, categorySkills]) => (
                  <div key={category} className="space-y-2">
                    <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">{category}</Label>
                    <div className="flex flex-wrap gap-2">
                      {categorySkills.map(skill => {
                        const added = skills.find(s => s.name === skill)
                        return (
                          <button key={skill} type="button"
                            onClick={() => {
                              if (added) setSkills(skills.filter(s => s.name !== skill))
                              else setSkills([...skills, { name: skill, level: 2 }])
                            }}
                            className={cn(
                              "px-3 py-1.5 rounded-full text-xs font-medium border transition-all",
                              added ? "bg-primary text-white border-primary" : "bg-background border-border text-muted-foreground hover:border-primary/50"
                            )}>
                            {added && "✓ "}{skill}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                ))}

                {skills.length > 0 && (
                  <div className="space-y-2">
                    <Label>Rate your proficiency</Label>
                    <div className="space-y-2">
                      {skills.map(skill => (
                        <SkillLevelTag key={skill.name} skill={skill.name} level={skill.level}
                          onChange={l => setSkills(skills.map(s => s.name === skill.name ? { ...s, level: l } : s))}
                          onRemove={() => setSkills(skills.filter(s => s.name !== skill.name))} />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* STEP 4: Experience & Links */}
            {step === 4 && (
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">Link your work and tell us about your background.</p>
                <div className="space-y-1.5">
                  <Label>GitHub URL</Label>
                  <Input placeholder="https://github.com/username" value={experience.github_url}
                    onChange={e => setExperience(ex => ({ ...ex, github_url: e.target.value }))} />
                </div>
                <div className="space-y-1.5">
                  <Label>LinkedIn URL</Label>
                  <Input placeholder="https://linkedin.com/in/username" value={experience.linkedin_url}
                    onChange={e => setExperience(ex => ({ ...ex, linkedin_url: e.target.value }))} />
                </div>
                <div className="space-y-1.5">
                  <Label>Portfolio / Website URL</Label>
                  <Input placeholder="https://yoursite.com" value={experience.portfolio_url}
                    onChange={e => setExperience(ex => ({ ...ex, portfolio_url: e.target.value }))} />
                </div>
                <div className="space-y-1.5">
                  <Label>Bio / About you</Label>
                  <Textarea placeholder="A brief description of your background, projects, and what drives you..."
                    value={experience.bio} onChange={e => setExperience(ex => ({ ...ex, bio: e.target.value }))} rows={4} />
                </div>
              </div>
            )}

            {/* STEP 5: Preferences */}
            {step === 5 && (
              <div className="space-y-5">
                <p className="text-sm text-muted-foreground">Help us personalize your experience.</p>

                <div className="space-y-2">
                  <Label>Preferred learning style</Label>
                  <ChipSelect options={LEARNING_STYLES} selected={preferences.learning_style ? [preferences.learning_style] : []} maxSelect={1}
                    onChange={v => setPreferences(p => ({ ...p, learning_style: v[v.length - 1] ?? "" }))} />
                </div>

                <div className="space-y-1.5">
                  <Label>Weekly hours available for learning</Label>
                  <Select value={preferences.weekly_hours} onValueChange={v => setPreferences(p => ({ ...p, weekly_hours: v }))}>
                    <SelectTrigger><SelectValue placeholder="Select hours" /></SelectTrigger>
                    <SelectContent>
                      {["5", "10", "15", "20", "30", "40+"].map(h => <SelectItem key={h} value={h}>{h} hours / week</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Preferred work environment</Label>
                  <ChipSelect options={WORK_ENVS} selected={preferences.work_environment ? [preferences.work_environment] : []} maxSelect={1}
                    onChange={v => setPreferences(p => ({ ...p, work_environment: v[v.length - 1] ?? "" }))} />
                </div>

                <div className="space-y-2">
                  <Label>What are you looking for?</Label>
                  <ChipSelect options={JOB_PREFS} selected={preferences.job_preference ? [preferences.job_preference] : []} maxSelect={1}
                    onChange={v => setPreferences(p => ({ ...p, job_preference: v[v.length - 1] ?? "" }))} />
                </div>

                <div className="space-y-2">
                  <Label>Career readiness (how ready do you feel?)</Label>
                  <div className="flex items-center gap-3">
                    <input type="range" min="0" max="100" step="5"
                      value={preferences.career_readiness}
                      onChange={e => setPreferences(p => ({ ...p, career_readiness: e.target.value }))}
                      className="flex-1 accent-primary" />
                    <span className="text-sm font-medium text-primary w-10 text-right">{preferences.career_readiness}%</span>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Navigation */}
        {saveError && (
          <div className="mt-4 p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-xs text-destructive">
            {saveError}
          </div>
        )}
        <div className="flex items-center justify-between mt-6">
          <Button variant="outline" onClick={() => setStep(s => Math.max(1, s - 1))} disabled={step === 1}>
            <ArrowLeft className="w-4 h-4 mr-1.5" /> Back
          </Button>
          <Button onClick={saveAndContinue} disabled={saving} className="min-w-32">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> :
              step === TOTAL_STEPS ? <>Complete Setup <CheckCircle2 className="w-4 h-4 ml-1.5" /></> :
              <>Next <ArrowRight className="w-4 h-4 ml-1.5" /></>}
          </Button>
        </div>

        <p className="text-center text-xs text-muted-foreground mt-4">
          You can always update your profile later from Settings
        </p>
      </div>
    </div>
  )
}

