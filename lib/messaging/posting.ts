import "server-only"

import { isCurrent, mayTalk } from "@/lib/messaging/contacts"
import { loadRoles, loadTutoring } from "@/lib/messaging/relations"
import type { Conversation } from "@/types/database"

const CLOSED_TUTOR_CHAT =
  "This chat is closed because the tutor is no longer assigned to this student. Your chapter leaders can help if you still need to reach them."
const CLOSED_DIRECT_CHAT =
  "You can read this conversation, but new messages are turned off because one of you has changed roles or left."

/** Why this member can't write in the conversation, or null when they can. */
export async function whyReadOnly(
  userId: string,
  conversation: Pick<Conversation, "conversation_type" | "student_id" | "tutor_user_id">,
  memberIds: string[]
): Promise<string | null> {
  const [roles, tutoring] = await Promise.all([loadRoles(memberIds), loadTutoring(userId)])
  if (!memberIds.includes(userId) || !roles.some((r) => r.userId === userId)) {
    return "You can't send messages in this conversation."
  }

  if (conversation.conversation_type === "tutor_student") {
    const stillAssigned = tutoring.some(
      (t) =>
        t.studentId === conversation.student_id &&
        t.tutorId === conversation.tutor_user_id &&
        isCurrent(t, roles)
    )
    return stillAssigned ? null : CLOSED_TUTOR_CHAT
  }

  const open = memberIds.some((id) => id !== userId && mayTalk(userId, id, roles, tutoring))
  return open ? null : CLOSED_DIRECT_CHAT
}
