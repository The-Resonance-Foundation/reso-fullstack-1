"use server"

import { createHash } from "node:crypto"
import { after } from "next/server"
import { revalidatePath } from "next/cache"
import { invalidForm, type ActionState } from "@/lib/actions/state"
import { verifySession } from "@/lib/auth/session"
import {
  findOpenThread,
  getInbox,
  getNewMessageContacts,
  type NewMessageContact,
  type ThreadMessage,
} from "@/lib/data/messages"
import { chapterForPair, contactsFor, type ActiveRole } from "@/lib/messaging/contacts"
import { notifyNewMessage } from "@/lib/messaging/notify"
import { whyReadOnly } from "@/lib/messaging/posting"
import { loadRoles, loadTutoring } from "@/lib/messaging/relations"
import { routes } from "@/lib/routes"
import { createAdminClient } from "@/lib/supabase/admin"
import { getServerClientOrThrow } from "@/lib/supabase/server"
import { messageSchema, startConversationSchema } from "@/lib/validations/messages"
import type { Conversation } from "@/types/database"

type Result<Extra> = (NonNullable<ActionState> & Extra) | undefined
type SendMessageState = Result<{ sent?: ThreadMessage }>
type StartConversationState = Result<{ conversationId?: string }>

const NOT_SENT = "Your message wasn't sent."

/** Saves a message as the signed-in member and tells the others. */
async function postMessage(conversationId: string, body: string): Promise<ThreadMessage | null> {
  const user = await verifySession()
  const supabase = await getServerClientOrThrow()
  const { data, error } = await supabase
    .from("messages")
    .insert({ conversation_id: conversationId, sender_id: user.id, body })
    .select("id, conversation_id, sender_id, body, created_at, deleted_at")
    .single()
  if (error) {
    console.error("postMessage", error.message)
    return null
  }

  after(() => notifyNewMessage({ conversationId, senderId: user.id, body }))
  revalidatePath(routes.portal.messages, "layout")
  return data
}

export async function sendMessage(
  _prev: SendMessageState,
  formData: FormData
): Promise<SendMessageState> {
  const input = messageSchema.safeParse(Object.fromEntries(formData))
  if (!input.success) return invalidForm(input.error)
  const { conversationId, body } = input.data

  const user = await verifySession()
  const supabase = await getServerClientOrThrow()
  const { data: conversation } = await supabase
    .from("conversations")
    .select("conversation_type, student_id, tutor_user_id, members:conversation_members(user_id)")
    .eq("id", conversationId)
    .maybeSingle<
      Pick<Conversation, "conversation_type" | "student_id" | "tutor_user_id"> & {
        members: { user_id: string }[]
      }
    >()
  if (!conversation) return { message: "We couldn't find this conversation." }

  const refusal = await whyReadOnly(
    user.id,
    conversation,
    conversation.members.map((m) => m.user_id)
  )
  if (refusal) return { message: refusal }

  const sent = await postMessage(conversationId, body)
  return sent ? { success: true, sent } : { message: NOT_SENT }
}

/** The people picker's list, loaded when someone starts a new message. */
export async function listContacts(): Promise<NewMessageContact[]> {
  return getNewMessageContacts()
}

/**
 * The same two people always get the same id, so pressing Send twice, or both
 * writing at once, can't open two conversations.
 */
function directConversationId(a: string, b: string) {
  const hash = createHash("sha256").update([a, b].sort().join(":")).digest("hex")
  return [
    hash.slice(0, 8),
    hash.slice(8, 12),
    `8${hash.slice(13, 16)}`,
    `8${hash.slice(17, 20)}`,
    hash.slice(20, 32),
  ].join("-")
}

async function openDirectConversation(
  userId: string,
  recipientId: string,
  roles: ActiveRole[]
): Promise<{ id: string } | { problem: string }> {
  const admin = createAdminClient()
  const id = directConversationId(userId, recipientId)
  const { error } = await admin.from("conversations").insert({
    id,
    chapter_id: chapterForPair(userId, recipientId, roles),
    conversation_type: "direct",
    created_by: userId,
  })
  const alreadyOpen = error?.code === "23505"
  if (error && !alreadyOpen) {
    console.error("openDirectConversation", error.message)
    // The database may still insist on a chapter.
    return error.code === "23502"
      ? { problem: "You two don't share a chapter yet, so messages between you aren't available. Please email them instead." }
      : { problem: NOT_SENT }
  }

  const { error: memberError } = await admin.from("conversation_members").upsert(
    [userId, recipientId].map((memberId) => ({ conversation_id: id, user_id: memberId })),
    { onConflict: "conversation_id,user_id", ignoreDuplicates: true }
  )
  if (memberError) {
    console.error("openDirectConversation members", memberError.message)
    return { problem: NOT_SENT }
  }
  return { id }
}

export async function startConversation(
  _prev: StartConversationState,
  formData: FormData
): Promise<StartConversationState> {
  const input = startConversationSchema.safeParse(Object.fromEntries(formData))
  if (!input.success) return invalidForm(input.error)
  const { recipientId, body } = input.data

  const user = await verifySession()
  const [roles, tutoring] = await Promise.all([
    loadRoles([user.id, recipientId]),
    loadTutoring(user.id),
  ])
  const allowed = contactsFor(user.id, roles, tutoring).some(({ id }) => id === recipientId)
  if (!allowed) return { message: "You can't start a conversation with this member." }

  const existing = findOpenThread(await getInbox(), recipientId, tutoring)
  const conversation = existing ?? (await openDirectConversation(user.id, recipientId, roles))
  if ("problem" in conversation) return { message: conversation.problem }

  const sent = await postMessage(conversation.id, body)
  return sent ? { success: true, conversationId: conversation.id } : { message: NOT_SENT }
}

export async function deleteMessage(messageId: string): Promise<ActionState> {
  const user = await verifySession()
  const supabase = await getServerClientOrThrow()
  const { data, error } = await supabase
    .from("messages")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", messageId)
    .eq("sender_id", user.id)
    .select("id")
  if (error) console.error("deleteMessage", error.message)
  if (!data?.length) return { message: "The message couldn't be deleted. Please try again." }

  revalidatePath(routes.portal.messages, "layout")
  return { success: true }
}
