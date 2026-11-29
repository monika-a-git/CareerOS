import React, { useState } from "react"
import { Link, useLocation, useNavigate } from "react-router-dom"
import {
  LayoutDashboard, Compass, Map, Users, FlaskConical, Briefcase,
  BarChart3, User, Settings, LogOut, Menu, X, Bell, ChevronRight
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Separator } from "@/components/ui/separator"
import { useAuth } from "@/contexts/AuthContext"
import { getInitials } from "@/lib/utils"
import { cn } from "@/lib/utils"
import { NotificationBell } from "@/components/layouts/NotificationBell"

const STUDENT_NAV = [
  { label: "Overview", href: "/student", icon: LayoutDashboard },
  { label: "Career Intelligence", href: "/student/career-intelligence", icon: Compass },
  { label: "My Roadmap", href: "/student/roadmap", icon: Map },
  { label: "MentorMatch", href: "/student/mentors", icon: Users },
  { label: "Career Proof Lab", href: "/student/proof-lab", icon: FlaskConical },
  { label: "Opportunity Hub", href: "/student/opportunities", icon: Briefcase },
  { label: "Progress", href: "/student/progress", icon: BarChart3 },
]

const STUDENT_BOTTOM_NAV = [
  { label: "Profile", href: "/student/profile", icon: User },
  { label: "Settings", href: "/student/settings", icon: Settings },
]

interface StudentShellProps {
  children: React.ReactNode
  title?: string
}

export default function StudentShell({ children, title }: StudentShellProps) {
  const { profile, signOut } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  async function handleSignOut() {
    await signOut()
    navigate("/")
  }

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="px-4 py-5 border-b border-border">
        <Link to="/student" className="flex items-center gap-2.5" onClick={() => setSidebarOpen(false)}>
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
            <Compass className="w-4 h-4 text-white" />
          </div>
          <span className="font-display font-bold text-navy-900 text-base">CareerOS</span>
        </Link>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {STUDENT_NAV.map(({ label, href, icon: Icon }) => {
          const active = location.pathname === href
          return (
            <Link key={href} to={href} onClick={() => setSidebarOpen(false)}
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all",
                active
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}>
              <Icon className="w-4 h-4 flex-shrink-0" />
              {label}
              {active && <ChevronRight className="w-3.5 h-3.5 ml-auto text-primary" />}
            </Link>
          )
        })}
      </nav>

      <Separator />

      {/* Bottom nav */}
      <div className="px-3 py-3 space-y-0.5">
        {STUDENT_BOTTOM_NAV.map(({ label, href, icon: Icon }) => {
          const active = location.pathname === href
          return (
            <Link key={href} to={href} onClick={() => setSidebarOpen(false)}
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all",
                active ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}>
              <Icon className="w-4 h-4" />
              {label}
            </Link>
          )
        })}
        <button onClick={handleSignOut}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-all">
          <LogOut className="w-4 h-4" />
          Sign out
        </button>
      </div>

      {/* User */}
      <div className="px-4 py-4 border-t border-border">
        <div className="flex items-center gap-3">
          <Avatar className="w-8 h-8">
            <AvatarImage src={profile?.avatar_url ?? ""} />
            <AvatarFallback className="text-xs">{getInitials(profile?.full_name ?? "U")}</AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-navy-900 truncate">{profile?.full_name}</p>
            <p className="text-xs text-muted-foreground truncate">{profile?.email}</p>
          </div>
        </div>
      </div>
    </div>
  )

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex flex-col w-60 border-r border-border bg-card shrink-0">
        <SidebarContent />
      </aside>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-navy-950/50" onClick={() => setSidebarOpen(false)} />
          <aside className="absolute left-0 top-0 h-full w-64 bg-card border-r border-border animate-slide-in">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top bar */}
        <header className="h-14 border-b border-border bg-card/50 flex items-center px-4 md:px-6 gap-4 shrink-0">
          <button className="md:hidden p-1" onClick={() => setSidebarOpen(true)}>
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex-1">
            {title && <h1 className="text-base font-semibold text-navy-900">{title}</h1>}
          </div>
          <NotificationBell />
          <Avatar className="w-8 h-8">
            <AvatarImage src={profile?.avatar_url ?? ""} />
            <AvatarFallback className="text-xs">{getInitials(profile?.full_name ?? "U")}</AvatarFallback>
          </Avatar>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  )
}

