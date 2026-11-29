import { createClient } from "@supabase/supabase-js"
import type { Database } from "../types/database"

const rawSupabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim()
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()

function normalizeSupabaseUrl(url?: string): string | undefined {
  if (!url) return undefined
  try {
    return new URL(url).origin
  } catch {
    return url.replace(/\/rest\/v1\/?$/i, "").replace(/\/+$/, "")
  }
}

const supabaseUrl = normalizeSupabaseUrl(rawSupabaseUrl)

// Demo mode: when env vars are missing we still export a typed client
// that returns empty data. This lets you browse the UI without a real Supabase project.
const DEMO_MODE = !supabaseUrl || !supabaseAnonKey

if (DEMO_MODE) {
  console.warn(
    "[CareerOS] Supabase env vars not set – running in DEMO MODE. " +
      "Copy .env.example to .env and add your project URL + anon key."
  )
}

export const supabase = DEMO_MODE
  ? // Lightweight stub so imports never explode
    (new Proxy({} as ReturnType<typeof createClient<Database>>, {
      get: (_target, prop) => {
        if (prop === "auth") {
          return {
            getSession: async () => ({ data: { session: null }, error: null }),
            getUser: async () => ({ data: { user: null }, error: null }),
            onAuthStateChange: (_event: unknown, _session: unknown) => ({
              data: { subscription: { unsubscribe: () => {} } },
            }),
            signInWithPassword: async () => ({
              data: {},
              error: { message: "Demo mode – connect Supabase to sign in." },
            }),
            signUp: async () => ({
              data: {},
              error: { message: "Demo mode – connect Supabase to sign up." },
            }),
            signOut: async () => ({ error: null }),
            resetPasswordForEmail: async () => ({ error: null }),
          }
        }
        // Return a chainable query stub for all other calls
        const stub: Record<string, unknown> = {}
        const chain = new Proxy(stub, {
          get: (_t, _p) =>
            typeof _p === "string" && ["then", "catch", "finally"].includes(_p)
              ? undefined
              : () => chain,
        })
        return () => chain
      },
    }) as ReturnType<typeof createClient<Database>>)
  : createClient<Database>(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })

export { DEMO_MODE }

