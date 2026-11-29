import { supabase, DEMO_MODE } from "@/lib/supabase"

export type NotificationType =
  | "booking_request"
  | "booking_accepted"
  | "booking_declined"
  | "booking_cancelled"
  | "booking_completed"
  | "proof_evaluated"
  | "opportunity_applied"
  | "info"

export interface AppNotification {
  id: string
  user_id: string
  type: NotificationType
  title: string
  message: string
  link: string | null
  is_read: boolean
  created_at: string
}

const STORAGE_KEY = "careeros_notifications_v1"
export const NOTIFICATIONS_EVENT = "careeros:notifications-updated"

function readAllLocal(): AppNotification[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    return JSON.parse(raw) as AppNotification[]
  } catch {
    return []
  }
}

function writeAllLocal(items: AppNotification[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, 200)))
  } catch {
    // ignore quota errors
  }
}

function emitUpdated() {
  window.dispatchEvent(new CustomEvent(NOTIFICATIONS_EVENT))
}

export async function fetchNotifications(userId: string): Promise<AppNotification[]> {
  if (!DEMO_MODE) {
    const { data, error } = await supabase
      .from("notifications")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(50)
    if (!error && data) {
      return data.map((n) => ({
        id: n.id,
        user_id: n.user_id,
        type: n.type,
        title: n.title,
        message: n.message,
        link: n.link,
        is_read: n.is_read,
        created_at: n.created_at,
      }))
    }
  }
  return readAllLocal()
    .filter((n) => n.user_id === userId)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
}

export async function createNotification(input: {
  user_id: string
  type: NotificationType
  title: string
  message: string
  link?: string | null
}): Promise<void> {
  const now = new Date().toISOString()

  if (!DEMO_MODE) {
    await supabase.from("notifications").insert({
      user_id: input.user_id,
      type: input.type,
      title: input.title,
      message: input.message,
      link: input.link ?? null,
    })
  } else {
    const existing = readAllLocal()
    const item: AppNotification = {
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      user_id: input.user_id,
      type: input.type,
      title: input.title,
      message: input.message,
      link: input.link ?? null,
      is_read: false,
      created_at: now,
    }
    writeAllLocal([item, ...existing])
  }

  emitUpdated()
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  if (!DEMO_MODE) {
    await supabase.from("notifications").update({ is_read: true }).eq("id", notificationId)
  } else {
    const all = readAllLocal().map((n) =>
      n.id === notificationId ? { ...n, is_read: true } : n
    )
    writeAllLocal(all)
  }
  emitUpdated()
}

export async function markAllNotificationsRead(userId: string): Promise<void> {
  if (!DEMO_MODE) {
    await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("user_id", userId)
      .eq("is_read", false)
  } else {
    const all = readAllLocal().map((n) =>
      n.user_id === userId ? { ...n, is_read: true } : n
    )
    writeAllLocal(all)
  }
  emitUpdated()
}
