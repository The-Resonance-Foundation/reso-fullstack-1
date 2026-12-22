"use server"

import { revalidatePath } from "next/cache"
import type { ActionState } from "@/lib/actions/state"
import { verifySession } from "@/lib/auth/session"
import { routes } from "@/lib/routes"
import { getServerClientOrThrow } from "@/lib/supabase/server"

/** Marks the signed-in member's own unread notifications, narrowed by `match`. */
async function markRead(match: { id?: string; link_path?: string }): Promise<ActionState> {
  const user = await verifySession()
  const supabase = await getServerClientOrThrow()
  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .match({ user_id: user.id, ...match })
    .is("read_at", null)
  if (error) {
    console.error("markRead", error.message)
    return { message: "Your notifications couldn't be updated. Please try again." }
  }
  revalidatePath(routes.portal.dashboard, "layout")
  return { success: true }
}

export async function markNotificationRead(id: string) {
  return markRead({ id })
}

export async function markAllNotificationsRead() {
  return markRead({})
}

export async function markConversationRead(conversationId: string) {
  return markRead({ link_path: routes.portal.messageThread(conversationId) })
}
