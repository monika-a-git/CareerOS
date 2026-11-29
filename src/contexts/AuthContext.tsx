import React, { createContext, useContext, useEffect, useState } from "react"
import type { User, Session } from "@supabase/supabase-js"
import { supabase, DEMO_MODE } from "../lib/supabase"
import type { Database } from "../types/database"

type Profile = Database["public"]["Tables"]["profiles"]["Row"]

const DEMO_SESSION_KEY = "careeros_demo_user_role"

function buildDemoProfile(role: "student" | "mentor"): Profile {
  const now = new Date().toISOString()
  return {
    id: role === "student" ? "demo-student-001" : "demo-mentor-001",
    email: role === "student" ? "priya.sharma@careeros.demo" : "ravi.kapoor@careeros.demo",
    role,
    full_name: role === "student" ? "Priya Sharma" : "Ravi Kapoor",
    avatar_url: null,
    onboarding_completed: true,
    created_at: now,
    updated_at: now,
  }
}

interface AuthContextType {
  user: User | null
  session: Session | null
  profile: Profile | null
  loading: boolean
  demoMode: boolean
  signIn: (email: string, password: string) => Promise<{ error: string | null }>
  signUp: (email: string, password: string, role: "student" | "mentor", fullName: string) => Promise<{ error: string | null }>
  signInDemo: (role: "student" | "mentor") => void
  signOut: () => Promise<void>
  resetPassword: (email: string) => Promise<{ error: string | null }>
  refreshProfile: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)

  async function fetchProfile(userId: string, authUser?: User | null) {
    if (DEMO_MODE) return
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .maybeSingle()

    if (!error && data) {
      setProfile(data as Profile)
      return
    }

    // Auto-create profile row on first authenticated session if email confirmation delayed insert
    if (authUser) {
      const metaRole = authUser.user_metadata?.role === "mentor" ? "mentor" : "student"
      const metaName = typeof authUser.user_metadata?.full_name === "string" ? authUser.user_metadata.full_name : null
      const { data: created } = await supabase
        .from("profiles")
        .upsert(
          {
            id: userId,
            email: authUser.email ?? "",
            role: metaRole,
            full_name: metaName,
            onboarding_completed: false,
          },
          { onConflict: "id" }
        )
        .select("*")
        .maybeSingle()

      if (created) {
        setProfile(created as Profile)
      } else {
        // Fallback in-memory profile if DB tables/policies aren't ready yet
        const now = new Date().toISOString()
        setProfile({
          id: userId,
          email: authUser.email ?? "",
          role: metaRole,
          full_name: metaName,
          avatar_url: null,
          onboarding_completed: false,
          created_at: now,
          updated_at: now,
        })
      }
    }
  }

  async function refreshProfile() {
    if (DEMO_MODE) return
    if (user) await fetchProfile(user.id, user)
  }

  useEffect(() => {
    if (DEMO_MODE) {
      const savedRole = localStorage.getItem(DEMO_SESSION_KEY) as "student" | "mentor" | null
      if (savedRole === "student" || savedRole === "mentor") {
        const demoProf = buildDemoProfile(savedRole)
        setProfile(demoProf)
        setUser({ id: demoProf.id, email: demoProf.email } as User)
      }
      setLoading(false)
      return
    }

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setUser(session?.user ?? null)
      if (session?.user) fetchProfile(session.user.id, session.user)
      setLoading(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        setSession(session)
        setUser(session?.user ?? null)
        if (session?.user) await fetchProfile(session.user.id, session.user)
        else setProfile(null)
        setLoading(false)
      }
    )
    return () => subscription.unsubscribe()
  }, [])

  function signInDemo(role: "student" | "mentor") {
    localStorage.setItem(DEMO_SESSION_KEY, role)
    const demoProf = buildDemoProfile(role)
    setProfile(demoProf)
    setUser({ id: demoProf.id, email: demoProf.email } as User)
  }

  async function signIn(email: string, password: string) {
    if (DEMO_MODE) {
      signInDemo("student")
      return { error: null }
    }
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    return { error: error?.message ?? null }
  }

  async function signUp(email: string, password: string, role: "student" | "mentor", fullName: string) {
    if (DEMO_MODE) {
      signInDemo(role)
      return { error: null }
    }
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { role, full_name: fullName },
        emailRedirectTo: `${window.location.origin}/auth/login`,
      },
    })
    if (error) return { error: error.message }

    if (data.user && data.session) {
      await supabase.from("profiles").upsert(
        {
          id: data.user.id,
          email,
          role,
          full_name: fullName,
          onboarding_completed: false,
        },
        { onConflict: "id" }
      )
    }
    return { error: null }
  }

  async function signOut() {
    if (DEMO_MODE) {
      localStorage.removeItem(DEMO_SESSION_KEY)
      setUser(null)
      setProfile(null)
      return
    }
    await supabase.auth.signOut()
    setProfile(null)
  }

  async function resetPassword(email: string) {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/reset-password`,
    })
    return { error: error?.message ?? null }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        loading,
        demoMode: DEMO_MODE,
        signIn,
        signUp,
        signInDemo,
        signOut,
        resetPassword,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error("useAuth must be used within AuthProvider")
  return ctx
}
