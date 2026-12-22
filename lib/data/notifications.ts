import "server-only"

import { cache } from "react"
import { safeNext } from "@/lib/auth/safe-next"
import { verifySession } from "@/lib/auth/session"
import { getServerClientOrThrow } from "@/lib/supabase/server"
import type { Notification } from "@/types/database"

/** The signed-in member's latest notifications. Links stay inside this site. */
export const getNotificationsForUser = cache(async (): Promise<Notification[]> => {
  const user = await verifySession()
  const supabase = await getServerClientOrThrow()
  const { data, error } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(30)
  if (error) {
    console.error("getNotificationsForUser", error.message)
    return []
  }
  return (data as Notification[]).map((notification) => ({
    ...notification,
    link_path: notification.link_path && safeNext(notification.link_path),
  }))
})

export const getUnreadNotificationCount = cache(async (): Promise<number> => {
  const user = await verifySession()
  const supabase = await getServerClientOrThrow()
  const { count, error } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .is("read_at", null)
  if (error) console.error("getUnreadNotificationCount", error.message)
  return count ?? 0
})
