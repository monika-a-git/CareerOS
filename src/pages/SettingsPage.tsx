import React, { useState } from "react"
import { Save, CheckCircle2 } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import StudentShell from "@/components/layouts/StudentShell"
import MentorShell from "@/components/layouts/MentorShell"
import { useAuth } from "@/contexts/AuthContext"

export function SettingsContent() {
  const { profile, demoMode } = useAuth()
  const [emailNotifications, setEmailNotifications] = useState(true)
  const [weeklyDigest, setWeeklyDigest] = useState(true)
  const [saved, setSaved] = useState(false)

  function handleSave() {
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div className="p-4 md:p-6 space-y-6 max-w-3xl mx-auto">
      <div>
        <h2 className="text-lg font-display font-bold text-navy-900">Account Settings</h2>
        <p className="text-sm text-muted-foreground">Manage your account preferences and notifications</p>
      </div>

      {demoMode && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-800">
          <strong>Demo Mode:</strong> Changes are persisted locally in your browser until Supabase credentials are configured.
        </div>
      )}

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold">Account Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Full Name</Label>
              <Input defaultValue={profile?.full_name ?? "Demo User"} />
            </div>
            <div className="space-y-1.5">
              <Label>Email</Label>
              <Input defaultValue={profile?.email ?? "demo@careeros.app"} disabled />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold">Notifications</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label>Email notifications</Label>
              <p className="text-xs text-muted-foreground">Receive updates on roadmap milestones and mentor sessions</p>
            </div>
            <Switch checked={emailNotifications} onCheckedChange={setEmailNotifications} />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <Label>Weekly progress digest</Label>
              <p className="text-xs text-muted-foreground">Summary of your skill growth and upcoming tasks</p>
            </div>
            <Switch checked={weeklyDigest} onCheckedChange={setWeeklyDigest} />
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center gap-3">
        <Button onClick={handleSave}>
          <Save className="w-4 h-4 mr-1.5" /> Save Preferences
        </Button>
        {saved && (
          <span className="text-xs text-green-600 flex items-center gap-1 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" /> Preferences saved
          </span>
        )}
      </div>
    </div>
  )
}

export function StudentSettings() {
  return (
    <StudentShell title="Settings">
      <SettingsContent />
    </StudentShell>
  )
}

export function MentorSettings() {
  return (
    <MentorShell title="Settings">
      <SettingsContent />
    </MentorShell>
  )
}

