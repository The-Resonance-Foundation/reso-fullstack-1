import "server-only"

import { getProfilesById } from "@/lib/data/profiles"
import { emailMessageNotification } from "@/lib/email/messages"
import { shouldEmailAbout } from "@/lib/messaging/email-throttle"
import { messagePreview } from "@/lib/messaging/text"
import { routes } from "@/lib/routes"
import { createAdminClient } from "@/lib/supabase/admin"

/** Tells everyone else in the conversation, in the portal and by email. */
export async function notifyNewMessage({
  conversationId,
  senderId,
  body,
}: {
  conversationId: string
  senderId: string
  body: string
}) {
  const admin = createAdminClient()
  const link = routes.portal.messageThread(conversationId)

  const { data: members } = await admin
    .from("conversation_members")
    .select("user_id")
    .eq("conversation_id", conversationId)
    .neq("user_id", senderId)
  const recipientIds = (members ?? []).map((m) => m.user_id as string)
  if (!recipientIds.length) return

  const { data: earlier } = await admin
    .from("notifications")
    .select("id, user_id, created_at, read_at")
    .in("user_id", recipientIds)
    .eq("link_path", link)
    .order("created_at", { ascending: false })
    .limit(50)

  const profiles = await getProfilesById([senderId, ...recipientIds])
  const senderName = profiles.get(senderId)?.full_name ?? "A Resonance member"

  const { error } = await admin.from("notifications").insert(
    recipientIds.map((userId) => ({
      user_id: userId,
      notification_type: "message",
      title: `New message from ${senderName}`,
      body: messagePreview(body, 120),
      link_path: link,
    }))
  )
  if (error) {
    console.error("notifyNewMessage", error.message)
    return
  }

  // The bell keeps one unread line per conversation, not one per message.
  const replaced = (earlier ?? []).filter((n) => !n.read_at).map((n) => n.id)
  if (replaced.length) {
    await admin.from("notifications").delete().in("id", replaced).is("read_at", null)
  }

  await emailMessageNotification({
    recipients: recipientIds
      .filter((id) => shouldEmailAbout((earlier ?? []).filter((n) => n.user_id === id)))
      .map((id) => ({
        email: profiles.get(id)?.email ?? null,
        name: profiles.get(id)?.full_name ?? null,
      })),
    senderName,
    preview: body,
    conversationId,
  })
}
