import React from "react"
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom"
import { AuthProvider, useAuth } from "./contexts/AuthContext"

// Pages
import LandingPage from "./pages/LandingPage"
import LoginPage from "./pages/auth/LoginPage"
import SignupPage from "./pages/auth/SignupPage"
import ForgotPasswordPage from "./pages/auth/ForgotPasswordPage"
import ResetPasswordPage from "./pages/auth/ResetPasswordPage"
import StudentOnboarding from "./pages/onboarding/StudentOnboarding"
import MentorOnboarding from "./pages/onboarding/MentorOnboarding"
import StudentDashboard from "./pages/student/StudentDashboard"
import MentorDashboard from "./pages/mentor/MentorDashboard"
import StudentCareerIntelligence from "./pages/student/CareerIntelligence"
import StudentRoadmap from "./pages/student/MyRoadmap"
import StudentMentorMatch from "./pages/student/MentorMatch"
import StudentMentorProfileView from "./pages/student/MentorProfileView"
import StudentProofLab from "./pages/student/CareerProofLab"
import StudentOpportunities from "./pages/student/OpportunityHub"
import StudentProgress from "./pages/student/Progress"
import StudentProfile from "./pages/student/ProfilePage"
import MentorProfile from "./pages/mentor/MentorProfilePage"
import MentorRequests from "./pages/mentor/Requests"
import MentorSessions from "./pages/mentor/Sessions"
import MentorStudents from "./pages/mentor/Students"
import MentorAvailability from "./pages/mentor/Availability"
import { StudentSettings, MentorSettings } from "./pages/SettingsPage"

function ProtectedRoute({ children, role }: { children: React.ReactNode; role?: "student" | "mentor" }) {
  const { user, profile, loading } = useAuth()

  if (loading) return <LoadingScreen />
  if (!user) return <Navigate to="/auth/login" replace />

  if (role && profile && profile.role !== role) {
    return <Navigate to={profile.role === "student" ? "/student" : "/mentor"} replace />
  }

  if (profile && !profile.onboarding_completed) {
    const onboardingPath = profile.role === "student" ? "/onboarding/student" : "/onboarding/mentor"
    if (window.location.pathname !== onboardingPath) {
      return <Navigate to={onboardingPath} replace />
    }
  }

  return <>{children}</>
}

function LoadingScreen() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="text-center space-y-4">
        <div className="w-12 h-12 rounded-xl bg-primary flex items-center justify-center mx-auto">
          <span className="text-white font-bold text-lg">C</span>
        </div>
        <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-sm text-muted-foreground">Loading CareerOS…</p>
      </div>
    </div>
  )
}

function RootRedirect() {
  const { user, profile, loading } = useAuth()
  if (loading) return <LoadingScreen />
  if (!user) return <Navigate to="/" replace />
  if (!profile?.onboarding_completed) {
    return <Navigate to={profile?.role === "mentor" ? "/onboarding/mentor" : "/onboarding/student"} replace />
  }
  return <Navigate to={profile?.role === "mentor" ? "/mentor" : "/student"} replace />
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/auth/login" element={<LoginPage />} />
          <Route path="/auth/signup" element={<SignupPage />} />
          <Route path="/auth/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/auth/reset-password" element={<ResetPasswordPage />} />

          {/* Onboarding */}
          <Route path="/onboarding/student" element={<ProtectedRoute role="student"><StudentOnboarding /></ProtectedRoute>} />
          <Route path="/onboarding/mentor" element={<ProtectedRoute role="mentor"><MentorOnboarding /></ProtectedRoute>} />

          {/* Student Dashboard */}
          <Route path="/student" element={<ProtectedRoute role="student"><StudentDashboard /></ProtectedRoute>} />
          <Route path="/student/career-intelligence" element={<ProtectedRoute role="student"><StudentCareerIntelligence /></ProtectedRoute>} />
          <Route path="/student/roadmap" element={<ProtectedRoute role="student"><StudentRoadmap /></ProtectedRoute>} />
          <Route path="/student/mentors" element={<ProtectedRoute role="student"><StudentMentorMatch /></ProtectedRoute>} />
          <Route path="/student/mentors/:mentorId" element={<ProtectedRoute role="student"><StudentMentorProfileView /></ProtectedRoute>} />
          <Route path="/student/proof-lab" element={<ProtectedRoute role="student"><StudentProofLab /></ProtectedRoute>} />
          <Route path="/student/opportunities" element={<ProtectedRoute role="student"><StudentOpportunities /></ProtectedRoute>} />
          <Route path="/student/progress" element={<ProtectedRoute role="student"><StudentProgress /></ProtectedRoute>} />
          <Route path="/student/profile" element={<ProtectedRoute role="student"><StudentProfile /></ProtectedRoute>} />
          <Route path="/student/settings" element={<ProtectedRoute role="student"><StudentSettings /></ProtectedRoute>} />

          {/* Mentor Dashboard */}
          <Route path="/mentor" element={<ProtectedRoute role="mentor"><MentorDashboard /></ProtectedRoute>} />
          <Route path="/mentor/profile" element={<ProtectedRoute role="mentor"><MentorProfile /></ProtectedRoute>} />
          <Route path="/mentor/requests" element={<ProtectedRoute role="mentor"><MentorRequests /></ProtectedRoute>} />
          <Route path="/mentor/sessions" element={<ProtectedRoute role="mentor"><MentorSessions /></ProtectedRoute>} />
          <Route path="/mentor/availability" element={<ProtectedRoute role="mentor"><MentorAvailability /></ProtectedRoute>} />
          <Route path="/mentor/students" element={<ProtectedRoute role="mentor"><MentorStudents /></ProtectedRoute>} />
          <Route path="/mentor/settings" element={<ProtectedRoute role="mentor"><MentorSettings /></ProtectedRoute>} />

          {/* Fallback */}
          <Route path="/dashboard" element={<RootRedirect />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}

