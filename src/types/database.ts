export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          email: string
          role: "student" | "mentor"
          full_name: string | null
          avatar_url: string | null
          onboarding_completed: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          email: string
          role: "student" | "mentor"
          full_name?: string | null
          avatar_url?: string | null
          onboarding_completed?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          role?: "student" | "mentor"
          full_name?: string | null
          avatar_url?: string | null
          onboarding_completed?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      student_profiles: {
        Row: {
          id: string
          profile_id: string
          college: string | null
          degree: string | null
          branch: string | null
          academic_year: string | null
          graduation_year: number | null
          bio: string | null
          github_url: string | null
          linkedin_url: string | null
          portfolio_url: string | null
          career_readiness: number | null
          weekly_hours: number | null
          learning_style: string | null
          work_environment: string | null
          job_preference: string | null
          target_career: string | null
          onboarding_step: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          profile_id: string
          college?: string | null
          degree?: string | null
          branch?: string | null
          academic_year?: string | null
          graduation_year?: number | null
          bio?: string | null
          github_url?: string | null
          linkedin_url?: string | null
          portfolio_url?: string | null
          career_readiness?: number | null
          weekly_hours?: number | null
          learning_style?: string | null
          work_environment?: string | null
          job_preference?: string | null
          target_career?: string | null
          onboarding_step?: number
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Omit<Database["public"]["Tables"]["student_profiles"]["Insert"], "id" | "profile_id" | "created_at">>
        Relationships: []
      }
      mentor_profiles: {
        Row: {
          id: string
          profile_id: string
          headline: string | null
          current_role: string | null
          company: string | null
          industry: string | null
          years_experience: number | null
          education: string | null
          bio: string | null
          linkedin_url: string | null
          github_url: string | null
          portfolio_url: string | null
          session_duration: number | null
          is_paid: boolean
          hourly_rate: number | null
          languages: string[]
          target_students: string[]
          expertise: string[]
          mentoring_topics: string[]
          mentor_type: "industry_professional" | "developer" | "ai_engineer" | "designer" | "final_year_student" | "experienced_peer"
          technologies: string[]
          career_paths: string[]
          session_types: string[]
          onboarding_step: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          profile_id: string
          headline?: string | null
          current_role?: string | null
          company?: string | null
          industry?: string | null
          years_experience?: number | null
          education?: string | null
          bio?: string | null
          linkedin_url?: string | null
          github_url?: string | null
          portfolio_url?: string | null
          session_duration?: number | null
          is_paid?: boolean
          hourly_rate?: number | null
          languages?: string[]
          target_students?: string[]
          expertise?: string[]
          mentoring_topics?: string[]
          mentor_type?: "industry_professional" | "developer" | "ai_engineer" | "designer" | "final_year_student" | "experienced_peer"
          technologies?: string[]
          career_paths?: string[]
          session_types?: string[]
          onboarding_step?: number
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Omit<Database["public"]["Tables"]["mentor_profiles"]["Insert"], "id" | "profile_id" | "created_at">>
        Relationships: []
      }
      skills: {
        Row: { id: string; name: string; category: string; created_at: string }
        Insert: { id?: string; name: string; category: string; created_at?: string }
        Update: Partial<Database["public"]["Tables"]["skills"]["Insert"]>
        Relationships: []
      }
      profile_skills: {
        Row: {
          id: string
          profile_id: string
          skill_id: string | null
          skill_name: string
          level: number
          source: "self_reported" | "assessment_verified" | "project_evidenced"
          verified_score: number | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          profile_id: string
          skill_id?: string | null
          skill_name: string
          level: number
          source?: "self_reported" | "assessment_verified" | "project_evidenced"
          verified_score?: number | null
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database["public"]["Tables"]["profile_skills"]["Insert"]>
        Relationships: []
      }
      career_interests: {
        Row: { id: string; profile_id: string; domain: string; target_roles: string[]; industries: string[]; goals: string; created_at: string; updated_at: string }
        Insert: { id?: string; profile_id: string; domain: string; target_roles: string[]; industries: string[]; goals: string; created_at?: string; updated_at?: string }
        Update: Partial<Database["public"]["Tables"]["career_interests"]["Insert"]>
        Relationships: []
      }
      projects: {
        Row: { id: string; profile_id: string; title: string; description: string | null; tech_stack: string[]; url: string | null; github_url: string | null; start_date: string | null; end_date: string | null; verified: boolean; created_at: string }
        Insert: { id?: string; profile_id: string; title: string; description?: string | null; tech_stack?: string[]; url?: string | null; github_url?: string | null; start_date?: string | null; end_date?: string | null; verified?: boolean; created_at?: string }
        Update: Partial<Database["public"]["Tables"]["projects"]["Insert"]>
        Relationships: []
      }
      experience: {
        Row: { id: string; profile_id: string; type: "internship" | "job" | "hackathon" | "volunteer"; title: string; organization: string; description: string | null; start_date: string | null; end_date: string | null; is_current: boolean; created_at: string }
        Insert: { id?: string; profile_id: string; type: "internship" | "job" | "hackathon" | "volunteer"; title: string; organization: string; description?: string | null; start_date?: string | null; end_date?: string | null; is_current?: boolean; created_at?: string }
        Update: Partial<Database["public"]["Tables"]["experience"]["Insert"]>
        Relationships: []
      }
      certifications: {
        Row: { id: string; profile_id: string; name: string; issuer: string; issue_date: string | null; credential_url: string | null; verified: boolean; created_at: string }
        Insert: { id?: string; profile_id: string; name: string; issuer: string; issue_date?: string | null; credential_url?: string | null; verified?: boolean; created_at?: string }
        Update: Partial<Database["public"]["Tables"]["certifications"]["Insert"]>
        Relationships: []
      }
      mentor_availability: {
        Row: { id: string; mentor_id: string; day_of_week: number; start_time: string; end_time: string; created_at: string }
        Insert: { id?: string; mentor_id: string; day_of_week: number; start_time: string; end_time: string; created_at?: string }
        Update: Partial<Database["public"]["Tables"]["mentor_availability"]["Insert"]>
        Relationships: []
      }
      career_recommendations: {
        Row: {
          id: string
          profile_id: string
          career_title: string
          description: string
          compatibility_score: number
          explanation: string
          required_skills: string[]
          existing_skills: string[]
          missing_skills: string[]
          responsibilities: string[]
          growth_opportunities: string | null
          entry_level_roles: string[]
          is_target: boolean
          is_demo: boolean
          created_at: string
        }
        Insert: {
          id?: string
          profile_id: string
          career_title: string
          description: string
          compatibility_score: number
          explanation: string
          required_skills?: string[]
          existing_skills?: string[]
          missing_skills?: string[]
          responsibilities?: string[]
          growth_opportunities?: string | null
          entry_level_roles?: string[]
          is_target?: boolean
          is_demo?: boolean
          created_at?: string
        }
        Update: Partial<Database["public"]["Tables"]["career_recommendations"]["Insert"]>
        Relationships: []
      }
      career_assessments: {
        Row: {
          id: string
          profile_id: string
          career_title: string
          status: "in_progress" | "completed"
          duration_minutes: number
          total_questions: number
          started_at: string
          completed_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          profile_id: string
          career_title: string
          status?: "in_progress" | "completed"
          duration_minutes?: number
          total_questions?: number
          started_at?: string
          completed_at?: string | null
          created_at?: string
        }
        Update: Partial<Database["public"]["Tables"]["career_assessments"]["Insert"]>
        Relationships: []
      }
      assessment_questions: {
        Row: {
          id: string
          assessment_id: string
          question_index: number
          question_type: "mcq" | "conceptual" | "scenario" | "coding"
          skill_tag: string
          difficulty: "easy" | "medium" | "hard"
          prompt: string
          options: Json
          correct_answer: string
          explanation: string
          created_at: string
        }
        Insert: {
          id?: string
          assessment_id: string
          question_index: number
          question_type: "mcq" | "conceptual" | "scenario" | "coding"
          skill_tag: string
          difficulty: "easy" | "medium" | "hard"
          prompt: string
          options?: Json
          correct_answer: string
          explanation?: string
          created_at?: string
        }
        Update: Partial<Database["public"]["Tables"]["assessment_questions"]["Insert"]>
        Relationships: []
      }
      assessment_answers: {
        Row: {
          id: string
          assessment_id: string
          question_id: string
          profile_id: string
          user_answer: string
          is_correct: boolean
          score: number
          ai_feedback: string | null
          answered_at: string
        }
        Insert: {
          id?: string
          assessment_id: string
          question_id: string
          profile_id: string
          user_answer: string
          is_correct?: boolean
          score?: number
          ai_feedback?: string | null
          answered_at?: string
        }
        Update: Partial<Database["public"]["Tables"]["assessment_answers"]["Insert"]>
        Relationships: []
      }
      assessment_results: {
        Row: {
          id: string
          assessment_id: string
          profile_id: string
          overall_score: number
          skill_scores: Json
          strengths: string[]
          weaknesses: string[]
          summary: string
          is_demo: boolean
          created_at: string
        }
        Insert: {
          id?: string
          assessment_id: string
          profile_id: string
          overall_score: number
          skill_scores?: Json
          strengths?: string[]
          weaknesses?: string[]
          summary?: string
          is_demo?: boolean
          created_at?: string
        }
        Update: Partial<Database["public"]["Tables"]["assessment_results"]["Insert"]>
        Relationships: []
      }
      skill_gap_analyses: {
        Row: {
          id: string
          profile_id: string
          career_title: string
          skill_name: string
          current_level: number
          required_level: number
          gap_score: number
          priority: "critical" | "high" | "medium" | "low"
          source: "self_reported" | "assessment_verified" | "project_evidenced"
          learning_action: string
          is_demo: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          profile_id: string
          career_title: string
          skill_name: string
          current_level: number
          required_level: number
          gap_score: number
          priority: "critical" | "high" | "medium" | "low"
          source?: "self_reported" | "assessment_verified" | "project_evidenced"
          learning_action?: string
          is_demo?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database["public"]["Tables"]["skill_gap_analyses"]["Insert"]>
        Relationships: []
      }
      analyzed_job_descriptions: {
        Row: {
          id: string
          profile_id: string
          company: string | null
          job_title: string | null
          source_url: string | null
          raw_text: string
          required_skills: string[]
          preferred_skills: string[]
          responsibilities: string[]
          qualifications: string[]
          match_estimate: number
          matched_skills: string[]
          missing_skills: string[]
          priorities: Json
          recommended_actions: string[]
          roadmap_modifications: Json
          is_demo: boolean
          created_at: string
        }
        Insert: {
          id?: string
          profile_id: string
          company?: string | null
          job_title?: string | null
          source_url?: string | null
          raw_text: string
          required_skills?: string[]
          preferred_skills?: string[]
          responsibilities?: string[]
          qualifications?: string[]
          match_estimate?: number
          matched_skills?: string[]
          missing_skills?: string[]
          priorities?: Json
          recommended_actions?: string[]
          roadmap_modifications?: Json
          is_demo?: boolean
          created_at?: string
        }
        Update: Partial<Database["public"]["Tables"]["analyzed_job_descriptions"]["Insert"]>
        Relationships: []
      }
      roadmaps: {
        Row: {
          id: string
          profile_id: string
          career_title: string
          title: string
          duration_weeks: number
          starting_level: string
          readiness_estimate: number
          target_skills: string[]
          objectives: string[]
          status: "active" | "archived"
          adaptation_history: Json
          is_demo: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          profile_id: string
          career_title: string
          title: string
          duration_weeks?: number
          starting_level?: string
          readiness_estimate?: number
          target_skills?: string[]
          objectives?: string[]
          status?: "active" | "archived"
          adaptation_history?: Json
          is_demo?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database["public"]["Tables"]["roadmaps"]["Insert"]>
        Relationships: []
      }
      roadmap_phases: {
        Row: {
          id: string
          roadmap_id: string
          phase_index: number
          title: string
          description: string
          objectives: string[]
          target_skills: string[]
          milestone_summary: string
          created_at: string
        }
        Insert: {
          id?: string
          roadmap_id: string
          phase_index: number
          title: string
          description?: string
          objectives?: string[]
          target_skills?: string[]
          milestone_summary?: string
          created_at?: string
        }
        Update: Partial<Database["public"]["Tables"]["roadmap_phases"]["Insert"]>
        Relationships: []
      }
      roadmap_weeks: {
        Row: {
          id: string
          roadmap_id: string
          phase_id: string
          week_number: number
          theme: string
          objectives: string[]
          skills: string[]
          checkpoint: string
          estimated_hours: number
          created_at: string
        }
        Insert: {
          id?: string
          roadmap_id: string
          phase_id: string
          week_number: number
          theme: string
          objectives?: string[]
          skills?: string[]
          checkpoint?: string
          estimated_hours?: number
          created_at?: string
        }
        Update: Partial<Database["public"]["Tables"]["roadmap_weeks"]["Insert"]>
        Relationships: []
      }
      roadmap_tasks: {
        Row: {
          id: string
          roadmap_id: string
          week_id: string
          task_index: number
          title: string
          description: string
          task_type: "Learn" | "Practice" | "Build" | "Assess" | "Research" | "Apply"
          duration_minutes: number
          difficulty: "Beginner" | "Intermediate" | "Advanced"
          resources: Json
          completion_criteria: string
          due_date: string | null
          created_at: string
        }
        Insert: {
          id?: string
          roadmap_id: string
          week_id: string
          task_index: number
          title: string
          description?: string
          task_type: "Learn" | "Practice" | "Build" | "Assess" | "Research" | "Apply"
          duration_minutes?: number
          difficulty?: "Beginner" | "Intermediate" | "Advanced"
          resources?: Json
          completion_criteria?: string
          due_date?: string | null
          created_at?: string
        }
        Update: Partial<Database["public"]["Tables"]["roadmap_tasks"]["Insert"]>
        Relationships: []
      }
      roadmap_milestones: {
        Row: {
          id: string
          roadmap_id: string
          phase_id: string | null
          title: string
          description: string
          target_week: number
          is_achieved: boolean
          achieved_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          roadmap_id: string
          phase_id?: string | null
          title: string
          description?: string
          target_week?: number
          is_achieved?: boolean
          achieved_at?: string | null
          created_at?: string
        }
        Update: Partial<Database["public"]["Tables"]["roadmap_milestones"]["Insert"]>
        Relationships: []
      }
      task_progress: {
        Row: {
          id: string
          profile_id: string
          task_id: string
          roadmap_id: string
          status: "pending" | "in_progress" | "completed" | "skipped"
          evidence_url: string | null
          evidence_note: string | null
          completed_at: string | null
          updated_at: string
        }
        Insert: {
          id?: string
          profile_id: string
          task_id: string
          roadmap_id: string
          status?: "pending" | "in_progress" | "completed" | "skipped"
          evidence_url?: string | null
          evidence_note?: string | null
          completed_at?: string | null
          updated_at?: string
        }
        Update: Partial<Database["public"]["Tables"]["task_progress"]["Insert"]>
        Relationships: []
      }
      roadmap_notes: {
        Row: {
          id: string
          profile_id: string
          roadmap_id: string
          week_id: string | null
          task_id: string | null
          content: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          profile_id: string
          roadmap_id: string
          week_id?: string | null
          task_id?: string | null
          content: string
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database["public"]["Tables"]["roadmap_notes"]["Insert"]>
        Relationships: []
      }
      mentor_bookings: {
        Row: {
          id: string
          mentor_id: string
          student_id: string
          session_date: string
          start_time: string
          end_time: string
          duration_minutes: number
          session_type: string
          objectives: string
          status: "Pending" | "Accepted" | "Declined" | "Cancelled" | "Completed"
          is_paid: boolean
          price_amount: number | null
          meeting_link: string | null
          mentor_notes: string | null
          student_notes: string | null
          decline_reason: string | null
          cancellation_reason: string | null
          cancelled_by: "student" | "mentor" | null
          completed_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          mentor_id: string
          student_id: string
          session_date: string
          start_time: string
          end_time: string
          duration_minutes?: number
          session_type: string
          objectives?: string
          status?: "Pending" | "Accepted" | "Declined" | "Cancelled" | "Completed"
          is_paid?: boolean
          price_amount?: number | null
          meeting_link?: string | null
          mentor_notes?: string | null
          student_notes?: string | null
          decline_reason?: string | null
          cancellation_reason?: string | null
          cancelled_by?: "student" | "mentor" | null
          completed_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database["public"]["Tables"]["mentor_bookings"]["Insert"]>
        Relationships: []
      }
      mentor_reviews: {
        Row: {
          id: string
          mentor_id: string
          student_id: string
          booking_id: string | null
          rating: number
          comment: string
          session_topic: string | null
          created_at: string
        }
        Insert: {
          id?: string
          mentor_id: string
          student_id: string
          booking_id?: string | null
          rating: number
          comment: string
          session_topic?: string | null
          created_at?: string
        }
        Update: Partial<Database["public"]["Tables"]["mentor_reviews"]["Insert"]>
        Relationships: []
      }
      mentor_ai_matches: {
        Row: {
          id: string
          student_id: string
          mentor_id: string
          match_score: number
          explanation: string
          matched_dimensions: Json
          is_demo: boolean
          created_at: string
        }
        Insert: {
          id?: string
          student_id: string
          mentor_id: string
          match_score: number
          explanation: string
          matched_dimensions?: Json
          is_demo?: boolean
          created_at?: string
        }
        Update: Partial<Database["public"]["Tables"]["mentor_ai_matches"]["Insert"]>
        Relationships: []
      }
      notifications: {
        Row: {
          id: string
          user_id: string
          type:
            | "booking_request"
            | "booking_accepted"
            | "booking_declined"
            | "booking_cancelled"
            | "booking_completed"
            | "proof_evaluated"
            | "opportunity_applied"
            | "info"
          title: string
          message: string
          link: string | null
          metadata: Json
          is_read: boolean
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          type?:
            | "booking_request"
            | "booking_accepted"
            | "booking_declined"
            | "booking_cancelled"
            | "booking_completed"
            | "proof_evaluated"
            | "opportunity_applied"
            | "info"
          title: string
          message: string
          link?: string | null
          metadata?: Json
          is_read?: boolean
          created_at?: string
        }
        Update: Partial<Database["public"]["Tables"]["notifications"]["Insert"]>
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
  }
}
