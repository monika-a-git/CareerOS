// Supabase Edge Function: careeros-ai
// Securely proxies AI requests to Gemini with JWT verification, rate limiting, and structured JSON prompt templates.
// Deploy with: supabase functions deploy careeros-ai
// Set secret: supabase secrets set GEMINI_API_KEY=your_key GEMINI_MODEL=gemini-2.0-flash

import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
}

// Simple per-user sliding window rate limiter (20 req/min per isolate)
const rateLimitMap = new Map<string, number[]>()
const RATE_LIMIT_MAX = 20
const RATE_LIMIT_WINDOW_MS = 60_000

function checkRateLimit(userId: string): boolean {
  const now = Date.now()
  const timestamps = (rateLimitMap.get(userId) ?? []).filter((t) => now - t < RATE_LIMIT_WINDOW_MS)
  if (timestamps.length >= RATE_LIMIT_MAX) return false
  timestamps.push(now)
  rateLimitMap.set(userId, timestamps)
  return true
}

function buildPrompt(action: string, payload: Record<string, unknown>): string {
  switch (action) {
    case "career_discovery":
      return `You are CareerOS Career Intelligence AI. Analyze the student's profile and return 4 realistic, explainable career recommendations as valid JSON.
Student Profile: ${JSON.stringify(payload.profile)}
Return JSON matching exactly:
{
  "recommendations": [
    {
      "career_title": "string",
      "description": "string",
      "compatibility_score": number (0-100),
      "explanation": "string explaining why based on their education, skills, interests, and goals",
      "required_skills": ["string"],
      "existing_skills": ["string"],
      "missing_skills": ["string"],
      "responsibilities": ["string"],
      "growth_opportunities": "string",
      "entry_level_roles": ["string"]
    }
  ]
}`

    case "generate_assessment":
      return `You are CareerOS Adaptive Skill Assessment AI. Generate 6 targeted questions (mix of mcq, conceptual, scenario, and coding) for the target career "${payload.careerTitle}".
Student Skills & Gaps: ${JSON.stringify(payload.context)}
For mcq/scenario questions provide 4 options. For conceptual/coding provide [] options and a clear model answer in correct_answer.
Return valid JSON:
{
  "career_title": "${payload.careerTitle}",
  "duration_minutes": 15,
  "questions": [
    {
      "question_index": number (1-based),
      "question_type": "mcq" | "conceptual" | "scenario" | "coding",
      "skill_tag": "string",
      "difficulty": "easy" | "medium" | "hard",
      "prompt": "string",
      "options": ["string"],
      "correct_answer": "string",
      "explanation": "string"
    }
  ]
}`

    case "evaluate_assessment":
      return `You are CareerOS Assessment Grader. Evaluate the student's answers fairly and constructively.
Career: ${payload.careerTitle}
Questions & Student Answers: ${JSON.stringify(payload.submissions)}
Return valid JSON:
{
  "overall_score": number (0-100),
  "skill_scores": { "SkillName": number (0-100) },
  "strengths": ["string"],
  "weaknesses": ["string"],
  "summary": "string",
  "question_feedback": [
    { "question_index": number, "is_correct": boolean, "score": number (0-100), "feedback": "string" }
  ]
}`

    case "analyze_skill_gaps":
      return `You are CareerOS Skill-Gap Analyzer. Compare demonstrated (assessment/project) and self-reported skills against "${payload.careerTitle}" requirements.
Student Skills: ${JSON.stringify(payload.skills)}
Assessment Results: ${JSON.stringify(payload.assessmentResult ?? null)}
Return valid JSON:
{
  "career_title": "${payload.careerTitle}",
  "gaps": [
    {
      "skill_name": "string",
      "current_level": number (0-100),
      "required_level": number (0-100),
      "gap_score": number (0-100),
      "priority": "critical" | "high" | "medium" | "low",
      "source": "self_reported" | "assessment_verified" | "project_evidenced",
      "learning_action": "string"
    }
  ]
}`

    case "analyze_jd":
      return `You are CareerOS Job Description Analyzer. Extract structured requirements from the job description and compare against the student's profile and skills.
Company: ${payload.company ?? "Unknown"}
Job Title: ${payload.jobTitle ?? "Unknown"}
Student Skills: ${JSON.stringify(payload.skills)}
Job Description Text:
${payload.rawText}

Return valid JSON:
{
  "company": "string or null",
  "job_title": "string or null",
  "required_skills": ["string"],
  "preferred_skills": ["string"],
  "responsibilities": ["string"],
  "qualifications": ["string"],
  "match_estimate": number (0-100),
  "matched_skills": ["string"],
  "missing_skills": ["string"],
  "priorities": [{ "skill": "string", "priority": "critical" | "high" | "medium" | "low", "reason": "string" }],
  "recommended_actions": ["string"],
  "roadmap_modifications": [
    {
      "action": "add_task" | "prioritize_skill" | "adjust_phase",
      "title": "string",
      "reason": "string",
      "skill": "string",
      "task_type": "Learn" | "Practice" | "Build" | "Assess" | "Research" | "Apply",
      "duration_minutes": number
    }
  ]
}`

    case "generate_roadmap":
      return `You are CareerOS AI Roadmap Architect. Generate a structured, personalized career roadmap.
Target Career: ${payload.careerTitle}
Weekly Hours Available: ${payload.weeklyHours ?? 10}
Skill Gaps: ${JSON.stringify(payload.gaps)}
Student Profile: ${JSON.stringify(payload.profile)}
Analyzed Job Descriptions: ${JSON.stringify(payload.jobDescriptions ?? [])}
IMPORTANT: Do NOT fabricate URLs. Only include well-known official documentation URLs if certain, otherwise set url to null and verified to false.
Generate 3-4 phases covering Foundations, Core Skills, Projects & Proof, and Interview/Opportunity Prep, with 1-2 weeks per phase and 2-3 actionable tasks per week.
Return valid JSON:
{
  "career_title": "${payload.careerTitle}",
  "title": "string",
  "duration_weeks": number,
  "starting_level": "Beginner" | "Intermediate" | "Advanced",
  "readiness_estimate": number (0-100),
  "target_skills": ["string"],
  "objectives": ["string"],
  "phases": [
    {
      "phase_index": number,
      "title": "string",
      "description": "string",
      "objectives": ["string"],
      "target_skills": ["string"],
      "milestone_title": "string",
      "milestone_description": "string",
      "weeks": [
        {
          "week_number": number,
          "theme": "string",
          "objectives": ["string"],
          "skills": ["string"],
          "checkpoint": "string",
          "estimated_hours": number,
          "tasks": [
            {
              "task_index": number,
              "title": "string",
              "description": "string",
              "task_type": "Learn" | "Practice" | "Build" | "Assess" | "Research" | "Apply",
              "duration_minutes": number,
              "difficulty": "Beginner" | "Intermediate" | "Advanced",
              "resources": [{ "title": "string", "url": "string or null", "verified": boolean, "note": "string" }],
              "completion_criteria": "string"
            }
          ]
        }
      ]
    }
  ]
}`

    case "adapt_roadmap":
      return `You are CareerOS Adaptive Roadmap Engine. Propose targeted modifications to an existing roadmap based on a new trigger (assessment results, JD analysis, availability change, or mentor feedback). Preserve existing progress.
Trigger: ${payload.trigger}
Context: ${JSON.stringify(payload.context)}
Current Roadmap Summary: ${JSON.stringify(payload.roadmapSummary)}
Return valid JSON:
{
  "summary": "string",
  "reason": "string",
  "new_readiness_estimate": number (0-100),
  "proposed_changes": [
    {
      "id": "string",
      "change_type": "add_week_tasks" | "reprioritize_skill" | "update_readiness" | "add_project",
      "target_week": number,
      "title": "string",
      "description": "string",
      "task": {
        "task_index": 99,
        "title": "string",
        "description": "string",
        "task_type": "Learn" | "Practice" | "Build" | "Assess" | "Research" | "Apply",
        "duration_minutes": number,
        "difficulty": "Beginner" | "Intermediate" | "Advanced",
        "resources": [{ "title": "string", "url": null, "verified": false }],
        "completion_criteria": "string"
      }
    }
  ]
}`

    case "mentor_matching":
      return `You are CareerOS MentorMatch AI. Recommend and rank mentors for a student based on:
1. Target Career (${payload.targetCareer ?? "Not set"})
2. Student Skill Gaps (${JSON.stringify(payload.skillGaps ?? [])})
3. Current Roadmap Phase (${JSON.stringify(payload.roadmapPhase ?? null)})
4. Student Interests & Goals (${JSON.stringify(payload.interests ?? [])})
5. Mentor Expertise, Technologies, Topics, Career Paths, and Weekly Availability.

Student Context: ${JSON.stringify(payload.studentContext)}
Available Mentors: ${JSON.stringify(payload.mentors)}

Explain every match transparently citing the exact overlapping skills, target career, roadmap phase, topics, and availability.
Return valid JSON:
{
  "recommendations": [
    {
      "mentor_id": "string (exact mentor id from input)",
      "match_score": number (0-100),
      "explanation": "string (clear, transparent 1-2 sentence explanation)",
      "matched_factors": [
        {
          "dimension": "target_career" | "skill_gaps" | "roadmap_phase" | "interests" | "topics" | "availability",
          "label": "string",
          "detail": "string"
        }
      ],
      "suggested_session_type": "string",
      "suggested_focus": "string"
    }
  ]
}`

    case "evaluate_proof":
      return `You are CareerOS Proof Lab Evaluator. Evaluate the student's submitted project/challenge work strictly based on the actual submitted content (description, code snippet, and uploaded file contents). Never fabricate evidence for empty or URL-only submissions.
Title: ${payload.title}
Target Skills: ${JSON.stringify(payload.skills ?? [])}
GitHub URL: ${payload.githubUrl ?? "None"}
Project URL: ${payload.projectUrl ?? "None"}
Description: ${payload.description ?? ""}
Code / File Content:
${payload.codeAndFiles ?? ""}

Return valid JSON:
{
  "overall_score": number (0-100),
  "passed": boolean (true if score >= 50 and substantial content provided),
  "summary": "string",
  "strengths": ["string"],
  "improvements": ["string"],
  "verified_skills": [{ "skill": "string", "level": number (30-95) }],
  "inspected_chars": number
}`

    default:
      throw new Error(`Unsupported AI action: ${action}`)
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders })
  }

  try {
    const authHeader = req.headers.get("Authorization")
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Missing Authorization header" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      })
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? ""
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? ""
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    })

    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      })
    }

    if (!checkRateLimit(user.id)) {
      return new Response(JSON.stringify({ error: "Rate limit exceeded. Please wait a minute and try again." }), {
        status: 429,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      })
    }

    const { action, payload } = await req.json()

    // Optional safe URL text extraction for JD analyzer (single fetch, 5s timeout, no unrestricted crawling)
    if (action === "fetch_jd_url") {
      const url = String(payload?.url ?? "")
      if (!url.startsWith("https://") && !url.startsWith("http://")) {
        return new Response(JSON.stringify({ error: "Invalid URL protocol" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        })
      }
      try {
        const controller = new AbortController()
        const timer = setTimeout(() => controller.abort(), 5000)
        const resp = await fetch(url, { signal: controller.signal, headers: { "User-Agent": "CareerOS-JD-Reader/1.0" } })
        clearTimeout(timer)
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`)
        const html = await resp.text()
        const stripped = html
          .replace(/<script[\s\S]*?<\/script>/gi, " ")
          .replace(/<style[\s\S]*?<\/style>/gi, " ")
          .replace(/<[^>]+>/g, " ")
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, 12000)
        if (stripped.length < 100) {
          return new Response(JSON.stringify({ ok: false, error: "Page content appears to be JavaScript-rendered or protected. Please paste the job description text directly." }), {
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          })
        }
        return new Response(JSON.stringify({ ok: true, text: stripped }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        })
      } catch {
        return new Response(JSON.stringify({ ok: false, error: "Could not fetch URL automatically. Please paste the job description text directly." }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        })
      }
    }

    const geminiKey = Deno.env.get("GEMINI_API_KEY")
    if (!geminiKey) {
      return new Response(JSON.stringify({ error: "GEMINI_API_KEY not configured on server" }), {
        status: 503,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      })
    }

    const model = Deno.env.get("GEMINI_MODEL") ?? "gemini-2.0-flash"
    const prompt = buildPrompt(action, payload ?? {})

    const geminiResp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.3,
            responseMimeType: "application/json",
          },
        }),
      }
    )

    if (!geminiResp.ok) {
      const errText = await geminiResp.text()
      return new Response(JSON.stringify({ error: `LLM provider error: ${geminiResp.status}`, details: errText }), {
        status: 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      })
    }

    const geminiJson = await geminiResp.json()
    const rawText = geminiJson?.candidates?.[0]?.content?.parts?.[0]?.text
    if (!rawText) {
      return new Response(JSON.stringify({ error: "Empty response from AI provider" }), {
        status: 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      })
    }

    const parsed = JSON.parse(rawText)
    return new Response(JSON.stringify({ data: parsed, source: "ai" }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    })
  } catch (err) {
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : "Internal server error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    })
  }
})

