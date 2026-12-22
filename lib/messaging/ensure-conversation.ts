import "server-only"

import { createAdminClient } from "@/lib/supabase/admin"

/** Opens the chat between a student's parent and their tutor, once. */
export async function ensureTutorStudentConversation({
  studentId,
  tutorUserId,
  chapterId,
}: {
  studentId: string
  tutorUserId: string
  chapterId: string
}): Promise<{ conversationId: string; error?: undefined } | { error: string; conversationId?: undefined }> {
  const admin = createAdminClient()
  const { data: student } = await admin
    .from("students")
    .select("parent_user_id")
    .eq("id", studentId)
    .maybeSingle()
  if (!student) return { error: "We couldn't find the student's parent." }

  const pair = { student_id: studentId, tutor_user_id: tutorUserId }
  const { error: createError } = await admin
    .from("conversations")
    .upsert(
      { ...pair, chapter_id: chapterId, conversation_type: "tutor_student" },
      { onConflict: "student_id,tutor_user_id", ignoreDuplicates: true }
    )
  const { data: conversation } = await admin
    .from("conversations")
    .select("id")
    .match(pair)
    .maybeSingle()
  if (createError || !conversation) {
    console.error("ensureTutorStudentConversation", createError?.message)
    return { error: "The chat could not be opened." }
  }

  const { error: memberError } = await admin.from("conversation_members").upsert(
    [student.parent_user_id, tutorUserId].map((userId) => ({
      conversation_id: conversation.id,
      user_id: userId,
    })),
    { onConflict: "conversation_id,user_id", ignoreDuplicates: true }
  )
  if (memberError) {
    console.error("ensureTutorStudentConversation", memberError.message)
    return { error: "The parent and tutor could not be added to their chat." }
  }
  return { conversationId: conversation.id }
}
