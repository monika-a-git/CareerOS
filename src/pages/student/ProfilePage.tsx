import React from "react"
import { User, Edit3, Code2, Link2, Globe, GraduationCap, Briefcase } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import StudentShell from "@/components/layouts/StudentShell"
import { useAuth } from "@/contexts/AuthContext"
import { getInitials } from "@/lib/utils"
import { Progress } from "@/components/ui/progress"
import { Link } from "react-router-dom"

const DEMO_SKILLS = [
  { name: "Python", level: 80 }, { name: "SQL", level: 65 }, { name: "Pandas", level: 75 },
  { name: "NumPy", level: 72 }, { name: "React", level: 60 }, { name: "Git", level: 68 },
]

export default function StudentProfile() {
  const { profile } = useAuth()
  const name = profile?.full_name ?? "Student"

  return (
    <StudentShell title="Profile">
      <div className="p-4 md:p-6 space-y-6 max-w-4xl mx-auto">
        {/* Profile header */}
        <Card>
          <CardContent className="p-6">
            <div className="flex items-start gap-5 flex-wrap">
              <Avatar className="w-16 h-16">
                <AvatarFallback className="text-xl font-bold">{getInitials(name)}</AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div>
                    <h2 className="text-xl font-display font-bold text-navy-900">{name}</h2>
                    <p className="text-sm text-muted-foreground">{profile?.email}</p>
                    <div className="flex flex-wrap gap-2 mt-2">
                      <Badge variant="violet">AI/ML Engineer Track</Badge>
                      <Badge variant="outline">B.Tech · CS · 3rd Year</Badge>
                    </div>
                  </div>
                  <Button size="sm" variant="outline" asChild>
                    <Link to="/onboarding/student"><Edit3 className="w-3.5 h-3.5 mr-1.5" /> Edit Profile</Link>
                  </Button>
                </div>
                <p className="text-sm text-muted-foreground mt-3 leading-relaxed">
                  Passionate about building intelligent systems. Interested in ML, data engineering and open source.
                  Looking for ML internship opportunities for summer 2025.
                </p>
                <div className="flex gap-3 mt-3">
                  <a href="#" className="text-muted-foreground hover:text-foreground transition-colors" aria-label="GitHub"><Code2 className="w-4 h-4" /></a>
                  <a href="#" className="text-muted-foreground hover:text-foreground transition-colors" aria-label="LinkedIn"><Link2 className="w-4 h-4" /></a>
                  <a href="#" className="text-muted-foreground hover:text-foreground transition-colors" aria-label="Website"><Globe className="w-4 h-4" /></a>
                </div>
              </div>
            </div>

            <div className="mt-5 pt-5 border-t border-border">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-navy-900">Profile completeness</span>
                <span className="text-sm font-bold text-primary">82%</span>
              </div>
              <Progress value={82} />
            </div>
          </CardContent>
        </Card>

        <div className="grid md:grid-cols-2 gap-5">
          {/* Education */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-primary" /> Education
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="p-3 bg-muted/50 rounded-lg">
                <p className="font-medium text-sm text-navy-900">IIT Bombay</p>
                <p className="text-xs text-muted-foreground">B.Tech in Computer Science & Engineering</p>
                <p className="text-xs text-muted-foreground">3rd Year · Graduating 2026</p>
              </div>
            </CardContent>
          </Card>

          {/* Career interests */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-primary" /> Career Interests
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div>
                <p className="text-xs text-muted-foreground mb-1.5">Target Roles</p>
                <div className="flex flex-wrap gap-1.5">
                  {["AI/ML Engineer", "Data Scientist"].map(r => <Badge key={r} variant="violet" className="text-xs">{r}</Badge>)}
                </div>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1.5">Industries</p>
                <div className="flex flex-wrap gap-1.5">
                  {["Technology", "FinTech", "EdTech"].map(i => <Badge key={i} variant="outline" className="text-xs">{i}</Badge>)}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Skills */}
          <Card className="md:col-span-2">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Skills</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid sm:grid-cols-2 gap-3">
                {DEMO_SKILLS.map(skill => (
                  <div key={skill.name}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-medium text-navy-800">{skill.name}</span>
                      <span className="text-muted-foreground">{skill.level}%</span>
                    </div>
                    <Progress value={skill.level} className="h-1.5" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </StudentShell>
  )
}

