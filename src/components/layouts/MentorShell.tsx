import React, { useState } from "react"
import { Link, useLocation, useNavigate } from "react-router-dom"
import {
  LayoutDashboard, User, Inbox, CalendarClock, Calendar, Users, Settings,
  LogOut, Menu, Bell, ChevronRight, Compass
} from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Separator } from "@/components/ui/separator"
import { useAuth } from "@/contexts/AuthContext"
import { getInitials, cn } from "@/lib/utils"
import { NotificationBell } from "@/components/layouts/NotificationBell"

const MENTOR_NAV = [
  { label: "Overview", href: "/mentor", icon: LayoutDashboard },
  { label: "My Profile", href: "/mentor/profile", icon: User },
  { label: "Requests", href: "/mentor/requests", icon: Inbox },
  { label: "Sessions", href: "/mentor/sessions", icon: CalendarClock },
  { label: "Availability", href: "/mentor/availability", icon: Calendar },
  { label: "Students", href: "/mentor/students", icon: Users },
  { label: "Settings", href: "/mentor/settings", icon: Settings },
]

interface MentorShellProps {
  children: React.ReactNode
  title?: string
}

export default function MentorShell({ children, title }: MentorShellProps) {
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
      <div className="px-4 py-5 border-b border-border">
        <Link to="/mentor" className="flex items-center gap-2.5" onClick={() => setSidebarOpen(false)}>
          <div className="w-8 h-8 rounded-lg bg-navy-900 flex items-center justify-center">
            <Compass className="w-4 h-4 text-white" />
          </div>
          <span className="font-display font-bold text-navy-900 text-base">CareerOS</span>
        </Link>
        <div className="mt-2 text-xs text-muted-foreground">Mentor Portal</div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {MENTOR_NAV.map(({ label, href, icon: Icon }) => {
          const active = location.pathname === href
          return (
            <Link key={href} to={href} onClick={() => setSidebarOpen(false)}
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all",
                active ? "bg-navy-900/10 text-navy-900 font-semibold" : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}>
              <Icon className="w-4 h-4 flex-shrink-0" />
              {label}
              {active && <ChevronRight className="w-3.5 h-3.5 ml-auto text-navy-700" />}
            </Link>
          )
        })}
      </nav>

      <Separator />

      <div className="px-3 py-3">
        <button onClick={handleSignOut}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-all">
          <LogOut className="w-4 h-4" />
          Sign out
        </button>
      </div>

      <div className="px-4 py-4 border-t border-border">
        <div className="flex items-center gap-3">
          <Avatar className="w-8 h-8">
            <AvatarImage src={profile?.avatar_url ?? ""} />
            <AvatarFallback className="text-xs bg-navy-100 text-navy-700">{getInitials(profile?.full_name ?? "M")}</AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-navy-900 truncate">{profile?.full_name}</p>
            <p className="text-xs text-muted-foreground">Mentor</p>
          </div>
        </div>
      </div>
    </div>
  )

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <aside className="hidden md:flex flex-col w-60 border-r border-border bg-card shrink-0">
        <SidebarContent />
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-navy-950/50" onClick={() => setSidebarOpen(false)} />
          <aside className="absolute left-0 top-0 h-full w-64 bg-card border-r border-border animate-slide-in">
            <SidebarContent />
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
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
            <AvatarFallback className="text-xs bg-navy-100 text-navy-700">{getInitials(profile?.full_name ?? "M")}</AvatarFallback>
          </Avatar>
        </header>

        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  )
}

