import React, { useEffect, useState } from "react"
import {
  FlaskConical,
  Plus,
  Code2,
  ExternalLink,
  Award,
  Trophy,
  Upload,
  CheckCircle2,
  AlertCircle,
  FileCode,
  Trash2,
  Sparkles,
  RefreshCw,
  Edit,
  Clock,
  Layers,
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import StudentShell from "@/components/layouts/StudentShell"
import { useAuth } from "@/contexts/AuthContext"
import {
  fetchStudentSubmissions,
  saveProofSubmission,
  deleteProofSubmission,
  evaluateProofSubmission,
  type ProofSubmission,
  type ProofFileAttachment,
} from "@/services/proofLabService"

export default function CareerProofLab() {
  const { user } = useAuth()
  const studentId = user?.id ?? "demo-student-001"

  const [submissions, setSubmissions] = useState<ProofSubmission[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [evaluatingId, setEvaluatingId] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<"projects" | "certifications" | "hackathons">("projects")

  // Form State
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [githubUrl, setGithubUrl] = useState("")
  const [projectUrl, setProjectUrl] = useState("")
  const [skillsText, setSkillsText] = useState("")
  const [codeSnippet, setCodeSnippet] = useState("")
  const [files, setFiles] = useState<ProofFileAttachment[]>([])
  const [formError, setFormError] = useState<string | null>(null)
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null)

  async function loadData() {
    setLoading(true)
    const list = await fetchStudentSubmissions(studentId)
    setSubmissions(list)
    setLoading(false)
  }

  useEffect(() => {
    loadData()
  }, [studentId])

  function resetForm() {
    setEditingId(null)
    setTitle("")
    setDescription("")
    setGithubUrl("")
    setProjectUrl("")
    setSkillsText("")
    setCodeSnippet("")
    setFiles([])
    setFormError(null)
  }

  function openCreate() {
    resetForm()
    setModalOpen(true)
  }

  function openEdit(sub: ProofSubmission) {
    setEditingId(sub.id)
    setTitle(sub.title)
    setDescription(sub.description)
    setGithubUrl(sub.github_url || "")
    setProjectUrl(sub.project_url || "")
    setSkillsText(sub.skills.join(", "))
    setCodeSnippet(sub.code_snippet || "")
    setFiles(sub.files || [])
    setFormError(null)
    setModalOpen(true)
  }

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const uploadedFiles = e.target.files
    if (!uploadedFiles || uploadedFiles.length === 0) return

    const newAttachments: ProofFileAttachment[] = []
    Array.from(uploadedFiles).forEach((f) => {
      newAttachments.push({
        name: f.name,
        size: f.size,
        type: f.type || "application/octet-stream",
        contentSnippet: `File: ${f.name} (${f.size} bytes)`,
      })
    })

    setFiles((prev) => [...prev, ...newAttachments])
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setFormError(null)

    if (!title.trim()) {
      setFormError("Project title is required.")
      return
    }
    if (!description.trim()) {
      setFormError("Please provide a project description or problem statement.")
      return
    }

    const skills = skillsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)

    const payload: Omit<ProofSubmission, "id" | "created_at" | "updated_at"> & { id?: string } = {
      ...(editingId ? { id: editingId } : {}),
      student_id: studentId,
      title: title.trim(),
      description: description.trim(),
      skills: skills.length > 0 ? skills : ["General Development"],
      github_url: githubUrl.trim() || null,
      project_url: projectUrl.trim() || null,
      code_snippet: codeSnippet.trim() || null,
      files,
      status: "submitted",
      evaluation: null,
    }

    await saveProofSubmission(payload)
    setSaveSuccess(editingId ? "Project updated successfully!" : "Project added and ready for evaluation.")
    setTimeout(() => setSaveSuccess(null), 3000)
    setModalOpen(false)
    resetForm()
    await loadData()
  }

  async function handleEvaluate(sub: ProofSubmission) {
    setEvaluatingId(sub.id)
    try {
      await evaluateProofSubmission(sub)
      await loadData()
    } finally {
      setEvaluatingId(null)
    }
  }

  async function handleDelete(id: string) {
    if (confirm("Are you sure you want to remove this project?")) {
      await deleteProofSubmission(id)
      await loadData()
    }
  }

  const verifiedCount = submissions.filter((s) => s.evaluation?.passed).length

  return (
    <StudentShell title="Career Proof Lab">
      <div className="p-4 md:p-6 space-y-6 max-w-5xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <FlaskConical className="w-5 h-5 text-amber-600" />
              <h2 className="text-xl font-display font-bold text-navy-900">Career Proof Lab</h2>
            </div>
            <p className="text-sm text-muted-foreground">
              Submit proof of your skills through projects, code, certifications, and AI evaluations
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" onClick={openCreate}>
              <Plus className="w-4 h-4 mr-1.5" /> Submit New Proof
            </Button>
          </div>
        </div>

        {saveSuccess && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-green-50 border border-green-200 text-xs text-green-900">
            <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" />
            <span>{saveSuccess}</span>
          </div>
        )}

        {/* Proof Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg flex items-center justify-center text-amber-600 bg-amber-50">
                <FlaskConical className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xl font-bold text-navy-900">{submissions.length}</div>
                <div className="text-xs text-muted-foreground">Projects Added</div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg flex items-center justify-center text-green-600 bg-green-50">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xl font-bold text-navy-900">{verifiedCount}</div>
                <div className="text-xs text-muted-foreground">Verified Proofs</div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg flex items-center justify-center text-blue-600 bg-blue-50">
                <Award className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xl font-bold text-navy-900">3</div>
                <div className="text-xs text-muted-foreground">Certifications</div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg flex items-center justify-center text-violet-600 bg-violet-50">
                <Trophy className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xl font-bold text-navy-900">2</div>
                <div className="text-xs text-muted-foreground">Hackathons</div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Section Tabs */}
        <div className="flex gap-2 border-b border-border pb-2">
          <Button
            size="sm"
            variant={activeTab === "projects" ? "default" : "ghost"}
            onClick={() => setActiveTab("projects")}
            className="text-xs"
          >
            Projects & Code Evidence ({submissions.length})
          </Button>
          <Button
            size="sm"
            variant={activeTab === "certifications" ? "default" : "ghost"}
            onClick={() => setActiveTab("certifications")}
            className="text-xs"
          >
            Certifications (3)
          </Button>
          <Button
            size="sm"
            variant={activeTab === "hackathons" ? "default" : "ghost"}
            onClick={() => setActiveTab("hackathons")}
            className="text-xs"
          >
            Hackathons & Awards (2)
          </Button>
        </div>

        {activeTab === "projects" && (
          <div className="space-y-4">
            {loading ? (
              <div className="space-y-3">
                {[1, 2].map((i) => (
                  <Card key={i} className="h-32 animate-pulse" />
                ))}
              </div>
            ) : submissions.length === 0 ? (
              <Card>
                <CardContent className="p-12 text-center space-y-3">
                  <FileCode className="w-10 h-10 text-muted-foreground mx-auto" />
                  <p className="text-sm font-medium text-navy-900">No project proof submitted yet</p>
                  <p className="text-xs text-muted-foreground">
                    Upload your GitHub repositories, code snippets, or project documents to get AI evaluations.
                  </p>
                  <Button size="sm" onClick={openCreate}>
                    Submit Your First Project
                  </Button>
                </CardContent>
              </Card>
            ) : (
              submissions.map((sub) => {
                const isEvaluating = evaluatingId === sub.id
                const isEvaluated = Boolean(sub.evaluation)
                const isPassed = sub.evaluation?.passed

                return (
                  <Card key={sub.id} className="hover:shadow-md transition-all">
                    <CardContent className="p-5 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-semibold text-base text-navy-900">{sub.title}</h3>
                            {isEvaluated && isPassed && (
                              <Badge variant="green" className="text-[10px] gap-1">
                                <CheckCircle2 className="w-3 h-3" /> Verified ({sub.evaluation?.overall_score}/100)
                              </Badge>
                            )}
                            {isEvaluated && !isPassed && (
                              <Badge variant="destructive" className="text-[10px]">
                                Needs Evidence ({sub.evaluation?.overall_score}/100)
                              </Badge>
                            )}
                            {!isEvaluated && (
                              <Badge variant="secondary" className="text-[10px]">
                                Pending Evaluation
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground leading-relaxed">{sub.description}</p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 text-xs gap-1"
                            onClick={() => handleEvaluate(sub)}
                            disabled={isEvaluating}
                          >
                            <Sparkles className="w-3.5 h-3.5 text-violet-600" />
                            {isEvaluating ? "Evaluating..." : isEvaluated ? "Re-evaluate" : "AI Evaluate"}
                          </Button>
                          <Button size="sm" variant="ghost" className="h-8 text-xs" onClick={() => openEdit(sub)}>
                            <Edit className="w-3.5 h-3.5" />
                          </Button>
                          <Button size="sm" variant="ghost" className="h-8 text-xs text-destructive hover:text-destructive" onClick={() => handleDelete(sub.id)}>
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </div>

                      {/* Skills Demonstrated */}
                      <div className="flex flex-wrap gap-1.5">
                        {sub.skills.map((s) => (
                          <Badge key={s} variant="secondary" className="text-[10px]">
                            {s}
                          </Badge>
                        ))}
                      </div>

                      {/* Code Snippet Preview */}
                      {sub.code_snippet && (
                        <div className="rounded-lg bg-navy-950 p-3 text-xs text-navy-100 font-mono overflow-x-auto max-h-32">
                          <pre>{sub.code_snippet}</pre>
                        </div>
                      )}

                      {/* Attached Files & Links */}
                      <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground pt-1 border-t border-border/60">
                        {sub.github_url && (
                          <a href={sub.github_url} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-primary hover:underline">
                            <Code2 className="w-3.5 h-3.5" /> GitHub Repo <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                        {sub.project_url && (
                          <a href={sub.project_url} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-primary hover:underline">
                            <ExternalLink className="w-3.5 h-3.5" /> Live Project
                          </a>
                        )}
                        {sub.files.length > 0 && (
                          <span className="flex items-center gap-1">
                            <Upload className="w-3.5 h-3.5" /> {sub.files.length} file(s) attached
                          </span>
                        )}
                        <span className="ml-auto text-[11px] text-muted-foreground flex items-center gap-1">
                          <Clock className="w-3 h-3" /> Updated {new Date(sub.updated_at).toLocaleDateString()}
                        </span>
                      </div>

                      {/* Evaluation Feedback Panel */}
                      {sub.evaluation && (
                        <div className="rounded-xl border border-violet-200 bg-violet-50/40 p-4 space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-navy-900 flex items-center gap-1.5">
                              <Sparkles className="w-3.5 h-3.5 text-violet-600" />
                              Proof Evaluation Report ({sub.evaluation.source === "ai" ? "Gemini AI" : "Verified Rubric"})
                            </span>
                            <span className="text-xs font-bold text-navy-900">
                              Score: {sub.evaluation.overall_score}/100
                            </span>
                          </div>
                          <p className="text-xs text-navy-800">{sub.evaluation.summary}</p>
                          <div className="grid sm:grid-cols-2 gap-2 text-xs">
                            <div className="bg-white/80 p-2.5 rounded-lg border border-violet-100">
                              <div className="font-semibold text-green-800 mb-1">Strengths Demonstrated</div>
                              <ul className="list-disc list-inside space-y-0.5 text-navy-900 text-[11px]">
                                {sub.evaluation.strengths.map((st, idx) => (
                                  <li key={idx}>{st}</li>
                                ))}
                              </ul>
                            </div>
                            <div className="bg-white/80 p-2.5 rounded-lg border border-violet-100">
                              <div className="font-semibold text-amber-800 mb-1">Areas for Growth</div>
                              <ul className="list-disc list-inside space-y-0.5 text-navy-900 text-[11px]">
                                {sub.evaluation.improvements.map((im, idx) => (
                                  <li key={idx}>{im}</li>
                                ))}
                              </ul>
                            </div>
                          </div>
                          {sub.evaluation.verified_skills.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 items-center pt-1">
                              <span className="text-[11px] text-muted-foreground mr-1">Verified in Profile:</span>
                              {sub.evaluation.verified_skills.map((vs) => (
                                <Badge key={vs.skill} variant="green" className="text-[10px]">
                                  {vs.skill}: {vs.level}%
                                </Badge>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )
              })
            )}
          </div>
        )}

        {/* Certifications Tab */}
        {activeTab === "certifications" && (
          <div className="space-y-3">
            {[
              { name: "Google Data Analytics Certificate", issuer: "Google / Coursera", date: "Oct 2024", verified: true },
              { name: "AWS Cloud Practitioner", issuer: "Amazon Web Services", date: "Aug 2024", verified: true },
              { name: "TensorFlow Developer Certificate", issuer: "Google", date: "In Progress", verified: false },
            ].map((c) => (
              <Card key={c.name}>
                <CardContent className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                      <Award className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-navy-900">{c.name}</h4>
                      <p className="text-xs text-muted-foreground">{c.issuer} · Issued {c.date}</p>
                    </div>
                  </div>
                  <Badge variant={c.verified ? "green" : "secondary"}>
                    {c.verified ? "✓ Verified Credential" : "In Progress"}
                  </Badge>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Hackathons Tab */}
        {activeTab === "hackathons" && (
          <div className="space-y-3">
            {[
              { name: "Smart India Hackathon 2024", result: "Finalist (Top 10)", domain: "AgriTech", date: "Sep 2024" },
              { name: "HackMIT 2024", result: "Best ML Hack", domain: "Healthcare AI", date: "Jul 2024" },
            ].map((h) => (
              <Card key={h.name}>
                <CardContent className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-violet-50 text-violet-600 flex items-center justify-center">
                      <Trophy className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-navy-900">{h.name}</h4>
                      <p className="text-xs text-muted-foreground">{h.domain} · {h.date}</p>
                    </div>
                  </div>
                  <Badge variant="violet">{h.result}</Badge>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Project Submission Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/60 backdrop-blur-xs">
          <div className="bg-card border border-border rounded-2xl shadow-xl w-full max-w-xl max-h-[90vh] overflow-y-auto">
            <div className="p-5 border-b border-border flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-navy-900">
                {editingId ? "Edit Project Proof" : "Submit Project Proof"}
              </h3>
              <Button size="sm" variant="ghost" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              {formError && (
                <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-xs text-destructive flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Project Title *</Label>
                <Input
                  placeholder="e.g. Distributed Task Queue in Go & Redis"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="h-9 text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Description & Architecture *</Label>
                <Textarea
                  placeholder="Explain what was built, how it works, technical decisions, and challenges solved..."
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Skills Demonstrated (comma-separated)</Label>
                <Input
                  placeholder="e.g. Python, PyTorch, Docker, REST API"
                  value={skillsText}
                  onChange={(e) => setSkillsText(e.target.value)}
                  className="h-9 text-xs"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">GitHub URL</Label>
                  <Input
                    placeholder="https://github.com/username/repo"
                    value={githubUrl}
                    onChange={(e) => setGithubUrl(e.target.value)}
                    className="h-9 text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Live Project URL</Label>
                  <Input
                    placeholder="https://project.vercel.app"
                    value={projectUrl}
                    onChange={(e) => setProjectUrl(e.target.value)}
                    className="h-9 text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Code Excerpt / Implementation Snippet</Label>
                <Textarea
                  placeholder="Paste representative code functions, schemas, or algorithms..."
                  rows={4}
                  value={codeSnippet}
                  onChange={(e) => setCodeSnippet(e.target.value)}
                  className="text-xs font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Upload Supporting Files (Source, PDF, Notebooks)</Label>
                <Input type="file" multiple onChange={handleFileUpload} className="h-9 text-xs" />
                {files.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {files.map((f, i) => (
                      <Badge key={i} variant="secondary" className="text-[10px]">
                        {f.name} ({(f.size / 1024).toFixed(1)} KB)
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
                <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">
                  {editingId ? "Save Changes" : "Submit Proof"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </StudentShell>
  )
}
