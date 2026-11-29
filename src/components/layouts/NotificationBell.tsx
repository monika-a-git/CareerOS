import React, { useEffect, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"
import { Bell, CheckCheck, Clock } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useAuth } from "@/contexts/AuthContext"
import { cn } from "@/lib/utils"
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  NOTIFICATIONS_EVENT,
  type AppNotification,
} from "@/services/notificationService"

export function NotificationBell() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const userId = user?.id ?? ""

  const [open, setOpen] = useState(false)
  const [items, setItems] = useState<AppNotification[]>([])
  const panelRef = useRef<HTMLDivElement>(null)

  async function refresh() {
    if (!userId) return
    const list = await fetchNotifications(userId)
    setItems(list)
  }

  useEffect(() => {
    refresh()
    const handler = () => {
      refresh()
    }
    window.addEventListener(NOTIFICATIONS_EVENT, handler)
    return () => window.removeEventListener(NOTIFICATIONS_EVENT, handler)
  }, [userId])

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    if (open) document.addEventListener("mousedown", onClickOutside)
    return () => document.removeEventListener("mousedown", onClickOutside)
  }, [open])

  const unreadCount = items.filter((i) => !i.is_read).length

  async function handleItemClick(item: AppNotification) {
    if (!item.is_read) {
      await markNotificationRead(item.id)
    }
    setOpen(false)
    if (item.link) {
      navigate(item.link)
    }
  }

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="p-2 hover:bg-muted rounded-lg transition-colors relative"
        aria-label="Notifications"
      >
        <Bell className="w-4 h-4 text-muted-foreground" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-destructive text-white text-[10px] font-bold flex items-center justify-center">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-card border border-border rounded-xl shadow-xl z-50 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-border">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-navy-900">Notifications</span>
              {unreadCount > 0 && (
                <Badge variant="violet" className="text-[10px]">{unreadCount} new</Badge>
              )}
            </div>
            {unreadCount > 0 && (
              <Button
                size="sm"
                variant="ghost"
                className="h-7 text-[11px] px-2"
                onClick={() => markAllNotificationsRead(userId)}
              >
                <CheckCheck className="w-3.5 h-3.5 mr-1" /> Mark all read
              </Button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-border">
            {items.length === 0 ? (
              <div className="p-6 text-center text-xs text-muted-foreground">
                No notifications yet. Updates on bookings, evaluations, and applications will appear here.
              </div>
            ) : (
              items.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => handleItemClick(n)}
                  className={cn(
                    "w-full text-left px-4 py-3 hover:bg-muted/50 transition-colors space-y-1",
                    !n.is_read && "bg-violet-50/40"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-navy-900">{n.title}</span>
                    {!n.is_read && <span className="w-2 h-2 rounded-full bg-primary shrink-0" />}
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">{n.message}</p>
                  <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                    <Clock className="w-3 h-3" />
                    {new Date(n.created_at).toLocaleString()}
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}
