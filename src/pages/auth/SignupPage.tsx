import React, { useState } from "react"
import { Link, useNavigate, useSearchParams } from "react-router-dom"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Compass, Eye, EyeOff, Loader2, GraduationCap, Users } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"
import { useAuth } from "@/contexts/AuthContext"

const schema = z.object({
  fullName: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
})

type FormData = z.infer<typeof schema>

export default function SignupPage() {
  const { signUp, demoMode } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [role, setRole] = useState<"student" | "mentor">(
    searchParams.get("role") === "mentor" ? "mentor" : "student"
  )
  const [showPassword, setShowPassword] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  async function onSubmit(data: FormData) {
    setServerError(null)
    const { error } = await signUp(data.email, data.password, role, data.fullName)
    if (error) {
      setServerError(error)
    } else {
      setSuccess(true)
      setTimeout(() => navigate(role === "student" ? "/onboarding/student" : "/onboarding/mentor"), 2000)
    }
  }

  return (
    <div className="min-h-screen bg-background flex">
      {/* Left decorative panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-navy-950 flex-col justify-between p-12">
        <Link to="/" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
            <Compass className="w-4 h-4 text-white" />
          </div>
          <span className="font-display font-bold text-white text-lg">CareerOS</span>
        </Link>
        <div className="space-y-6">
          <h2 className="text-3xl font-display font-bold text-white leading-tight">
            Build the career<br />you've always wanted.
          </h2>
          <div className="space-y-3">
            {[
              "AI-driven career path discovery",
              "Personalized week-by-week roadmaps",
              "Connect with 2,000+ industry mentors",
              "Build a portfolio that gets you hired",
            ].map((item) => (
              <div key={item} className="flex items-center gap-2.5 text-sm text-navy-300">
                <div className="w-1.5 h-1.5 rounded-full bg-primary flex-shrink-0" />
                {item}
              </div>
            ))}
          </div>
        </div>
        <p className="text-xs text-navy-500">© 2024 CareerOS · All rights reserved</p>
      </div>

      {/* Right signup panel */}
      <div className="flex-1 flex items-center justify-center p-6 overflow-y-auto">
        <div className="w-full max-w-sm space-y-6 py-8">
          <div className="lg:hidden flex justify-center mb-4">
            <Link to="/" className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                <Compass className="w-4 h-4 text-white" />
              </div>
              <span className="font-display font-bold text-navy-900 text-lg">CareerOS</span>
            </Link>
          </div>

          <div className="space-y-1">
            <h1 className="text-2xl font-display font-bold text-navy-900">Create your account</h1>
            <p className="text-sm text-muted-foreground">Join CareerOS for free</p>
          </div>

          {/* Role selector */}
          <div>
            <Label className="mb-2 block">I am a…</Label>
            <div className="grid grid-cols-2 gap-3">
              {([
                { val: "student", label: "Student", Icon: GraduationCap, desc: "Looking to build my career" },
                { val: "mentor", label: "Mentor", Icon: Users, desc: "Looking to guide students" },
              ] as const).map(({ val, label, Icon, desc }) => (
                <button key={val} type="button" onClick={() => setRole(val)}
                  className={cn(
                    "flex flex-col items-center gap-1.5 p-4 rounded-xl border-2 transition-all text-center",
                    role === val
                      ? "border-primary bg-primary/5 text-primary"
                      : "border-border hover:border-primary/40 text-muted-foreground"
                  )}>
                  <Icon className="w-5 h-5" />
                  <span className="text-sm font-semibold">{label}</span>
                  <span className="text-xs">{desc}</span>
                </button>
              ))}
            </div>
          </div>

          {demoMode && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-800">
              <strong>Demo mode:</strong> Sign-up requires Supabase. Configure <code>.env</code> to enable it.
            </div>
          )}

          {success && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-xs text-green-800">
              Account created! Check your email to verify, then we'll set up your profile…
            </div>
          )}

          {serverError && (
            <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-3 text-xs text-destructive">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="fullName">Full name</Label>
              <Input id="fullName" placeholder="Priya Sharma" {...register("fullName")} />
              {errors.fullName && <p className="text-xs text-destructive">{errors.fullName.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" placeholder="you@example.com" {...register("email")} />
              {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input id="password" type={showPassword ? "text" : "password"} placeholder="Min. 8 characters"
                  {...register("password")} className="pr-10" />
                <button type="button" onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors">
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="confirmPassword">Confirm password</Label>
              <Input id="confirmPassword" type="password" placeholder="••••••••" {...register("confirmPassword")} />
              {errors.confirmPassword && <p className="text-xs text-destructive">{errors.confirmPassword.message}</p>}
            </div>

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting
                ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Creating account…</>
                : `Create ${role} account`}
            </Button>
          </form>

          <p className="text-xs text-muted-foreground text-center">
            By signing up you agree to our{" "}
            <a href="#" className="underline hover:text-foreground">Terms</a> and{" "}
            <a href="#" className="underline hover:text-foreground">Privacy Policy</a>
          </p>

          <p className="text-center text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link to="/auth/login" className="text-primary font-medium hover:underline">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  )
}

