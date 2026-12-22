import "server-only"

import { cache } from "react"
import { ledChapterIds } from "@/lib/auth/role-rules"
import { canAuditMessages } from "@/lib/auth/permissions"
import { getUserRoles, verifySession } from "@/lib/auth/session"
import { fetchAll } from "@/lib/data/fetch-all"
import { getProfilesById } from "@/lib/data/profiles"
import {
  contactsFor,
  describeMember,
  isBoardThread,
  type Contact,
  type Tutoring,
} from "@/lib/messaging/contacts"
import { loadBoardIds, loadChildren, loadRoles, loadTutoring } from "@/lib/messaging/relations"
import { routes } from "@/lib/routes"
import { getServerClientOrThrow } from "@/lib/supabase/server"
import type { Conversation, Message } from "@/types/database"
import { isOrgAdmin } from "@/types/enums"

type ThreadPerson = {
  id: string
  name: string
  /** Role and chapter, e.g. "Tutor, Rock Hill". */
  detail: string
}

export type ThreadSummary = Pick<
  Conversation,
  "id" | "chapter_id" | "conversation_type" | "student_id" | "tutor_user_id"
> & {
  /** The student a tutor chat is about. */
  student: string | null
  chapter: string | null
  members: ThreadPerson[]
  lastMessage: { body: string; senderId: string; createdAt: string } | null
  /** Time of the latest message, or of opening while there are none. */
  activeAt: string
}

export type InboxThread = ThreadSummary & {
  /** The other member. */
  person: ThreadPerson
  unread: boolean
}

export type ThreadMessage = Pick<
  Message,
  "id" | "conversation_id" | "sender_id" | "body" | "created_at" | "deleted_at"
>

type ConversationRow = Conversation & { members: { user_id: string }[] }

type LastMessageRow = {
  conversation_id: string
  sender_id: string
  body: string
  message_created_at: string
}

const MESSAGE_COLUMNS = "id, conversation_id, sender_id, body, created_at, deleted_at"
const LATEST_MESSAGES = 100

const CONVERSATION_COLUMNS =
  "*, students(first_name, last_name), chapters(name, slug), members:conversation_members(user_id)"

const FORMER_MEMBER = { id: "", name: "Former member", detail: "No longer active" }

/** Adds names, roles and the latest message, newest conversation first. */
async function summarize(rows: ConversationRow[]): Promise<ThreadSummary[]> {
  if (!rows.length) return []
  const supabase = await getServerClientOrThrow()
  const memberIds = [...new Set(rows.flatMap((row) => row.members.map((m) => m.user_id)))]
  const [profiles, roles, lastMessages] = await Promise.all([
    getProfilesById(memberIds),
    loadRoles(memberIds),
    fetchAll<LastMessageRow>(
      "get_conversation_last_messages",
      supabase
        .rpc("get_conversation_last_messages", { p_conversation_ids: rows.map((r) => r.id) })
        .order("conversation_id")
    ),
  ])
  const lastById = new Map(lastMessages.map((m) => [m.conversation_id, m]))

  function describe(row: ConversationRow, id: string) {
    if (row.conversation_type !== "tutor_student") return describeMember(id, roles)
    const role = id === row.tutor_user_id ? "Tutor" : "Parent"
    return row.chapters ? `${role}, ${row.chapters.name}` : role
  }

  return rows
    .map((row) => {
      const last = lastById.get(row.id)
      return {
        id: row.id,
        chapter_id: row.chapter_id,
        conversation_type: row.conversation_type,
        student_id: row.student_id,
        tutor_user_id: row.tutor_user_id,
        student: row.students ? `${row.students.first_name} ${row.students.last_name}` : null,
        chapter: row.chapters?.name ?? null,
        members: row.members.map(({ user_id: id }) => ({
          id,
          name: profiles.get(id)?.full_name ?? "Member",
          detail: describe(row, id),
        })),
        lastMessage: last
          ? { body: last.body, senderId: last.sender_id, createdAt: last.message_created_at }
          : null,
        activeAt: last?.message_created_at ?? row.created_at,
      }
    })
    .sort((a, b) => Date.parse(b.activeAt) - Date.parse(a.activeAt))
}

/** Links of the conversations with something the member hasn't opened yet. */
const getUnreadThreadLinks = cache(async (): Promise<Set<string>> => {
  const user = await verifySession()
  const supabase = await getServerClientOrThrow()
  const rows = await fetchAll<{ link_path: string }>(
    "getUnreadThreadLinks",
    supabase
      .from("notifications")
      .select("link_path")
      .eq("user_id", user.id)
      .eq("notification_type", "message")
      .is("read_at", null)
      .order("id")
  )
  return new Set(rows.map((row) => row.link_path))
})

/** The signed-in member's conversations, newest message first. */
export const getInbox = cache(async (): Promise<InboxThread[]> => {
  const user = await verifySession()
  const supabase = await getServerClientOrThrow()
  const [rows, unread] = await Promise.all([
    fetchAll<ConversationRow>(
      "getInbox",
      supabase
        .from("conversations")
        .select(`${CONVERSATION_COLUMNS}, mine:conversation_members!inner(user_id)`)
        .eq("mine.user_id", user.id)
        .order("id")
    ),
    getUnreadThreadLinks(),
  ])
  return (await summarize(rows)).map((thread) => ({
    ...thread,
    person: thread.members.find((m) => m.id !== user.id) ?? FORMER_MEMBER,
    unread: unread.has(routes.portal.messageThread(thread.id)),
  }))
})

const getBoardIds = cache(loadBoardIds)

/** Leaders review their chapters' threads, but only the board reads its own. */
async function canReviewRow(row: ConversationRow): Promise<boolean> {
  if (!(await canAuditMessages(row.chapter_id))) return false
  const memberIds = row.members.map((member) => member.user_id)
  if (!isBoardThread(row.conversation_type, memberIds, await getBoardIds())) return true
  return (await getUserRoles()).some((held) => held.role === "board_of_director")
}

/** Conversations the signed-in leader may review. */
export async function getReviewableThreads(): Promise<ThreadSummary[]> {
  const roles = await getUserRoles()
  if (!(await canAuditMessages())) return []

  const supabase = await getServerClientOrThrow()
  let query = supabase.from("conversations").select(CONVERSATION_COLUMNS).order("id")
  if (!isOrgAdmin(roles.map((held) => held.role))) {
    query = query.in(
      "chapter_id",
      ledChapterIds(roles.filter((held) => held.role === "chapter_president"))
    )
  }
  const rows = await fetchAll<ConversationRow>("getReviewableThreads", query)
  const allowed = await Promise.all(rows.map(canReviewRow))
  return summarize(rows.filter((_, i) => allowed[i]))
}

/** One conversation, and what the signed-in member is to it. */
export const getThread = cache(async (conversationId: string) => {
  const user = await verifySession()
  const supabase = await getServerClientOrThrow()
  const { data } = await supabase
    .from("conversations")
    .select(CONVERSATION_COLUMNS)
    .eq("id", conversationId)
    .maybeSingle()
  if (!data) return null

  const [thread] = await summarize([data as unknown as ConversationRow])
  return {
    ...thread,
    person: thread.members.find((m) => m.id !== user.id) ?? FORMER_MEMBER,
    isMember: thread.members.some((m) => m.id === user.id),
    canReview: await canReviewRow(data as unknown as ConversationRow),
    unread: (await getUnreadThreadLinks()).has(routes.portal.messageThread(thread.id)),
  }
})

/**
 * The latest messages, oldest first. The screen loads earlier ones itself.
 * Deleted ones keep their text only for someone reviewing the conversation.
 */
export async function getLatestMessages(
  conversationId: string,
  { withDeletedText = false } = {}
): Promise<ThreadMessage[]> {
  const supabase = await getServerClientOrThrow()
  const { data, error } = await supabase
    .from("messages")
    .select(MESSAGE_COLUMNS)
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: false })
    .limit(LATEST_MESSAGES)
  if (error) throw new Error(error.message)
  return (data as ThreadMessage[])
    .map((message) =>
      message.deleted_at && !withDeletedText ? { ...message, body: "" } : message
    )
    .reverse()
}

export type NewMessageContact = Contact & {
  name: string
  /** An open conversation with this person, to carry on instead of starting one. */
  threadId: string | null
}

/** The latest conversation with this person that is still open for writing. */
export function findOpenThread(inbox: InboxThread[], personId: string, tutoring: Tutoring[]) {
  return inbox.find(
    (thread) =>
      thread.person.id === personId &&
      (thread.conversation_type === "direct" ||
        tutoring.some(
          (t) => t.studentId === thread.student_id && t.tutorId === thread.tutor_user_id
        ))
  )
}

/** Everyone the signed-in member may write to, closest people first. */
export async function getNewMessageContacts(): Promise<NewMessageContact[]> {
  const user = await verifySession()
  const mine = await getUserRoles()
  const seesAllFamilies = isOrgAdmin(mine.map((held) => held.role))
  const [roles, tutoring, children, inbox] = await Promise.all([
    loadRoles(),
    loadTutoring(user.id),
    loadChildren(seesAllFamilies ? null : ledChapterIds(mine)),
    getInbox(),
  ])

  const contacts = contactsFor(user.id, roles, tutoring, children)
  const profiles = await getProfilesById(contacts.map((contact) => contact.id))
  return contacts
    .map((contact) => ({
      ...contact,
      name: profiles.get(contact.id)?.full_name ?? "Member",
      threadId: findOpenThread(inbox, contact.id, tutoring)?.id ?? null,
    }))
    .sort(
      (a, b) =>
        a.rank - b.rank || a.group.localeCompare(b.group) || a.name.localeCompare(b.name)
    )
}
