import "server-only"

import { getProfilesById } from "@/lib/data/profiles"
import { sendLessonCancelledEmails } from "@/lib/email/lessons"
import { sendTutoringEndedEmails } from "@/lib/email/students"
import { createAdminClient } from "@/lib/supabase/admin"
import type { AppRole } from "@/types/enums"
import { ROLE_LABELS } from "@/types/roles"

/**
 * The only places a role is given or taken away. Neither function checks
 * permission: callers must have asked canAssignRole or canRemoveRole first.
 */
type RoleChange = {
  userId: string
  role: AppRole
  /** Null for organization-wide roles. */
  chapterId: string | null
  actorId: string
}

/** Organization-wide roles have no chapter, and SQL's "= null" matches nothing. */
const chapterFilter = (chapterId: string | null) =>
  ["chapter_id", chapterId ? "eq" : "is", chapterId] as const

export async function grantRole(
  change: RoleChange
): Promise<"granted" | "already_held" | "failed"> {
  const { userId, role, chapterId } = change
  const admin = createAdminClient()

  const { data: held, error: lookupError } = await admin
    .from("user_roles")
    .select("id, status")
    .match({ user_id: userId, role })
    .filter(...chapterFilter(chapterId))
  if (lookupError) {
    console.error("grantRole", lookupError.message)
    return "failed"
  }
  if (held.some((row) => row.status === "active")) return "already_held"

  const { error } = held.length
    ? await admin.from("user_roles").update({ status: "active" }).eq("id", held[0].id)
    : await admin
        .from("user_roles")
        .insert({ user_id: userId, role, chapter_id: chapterId, status: "active" })
  if (error?.code === "23505") return "already_held"
  if (error) {
    console.error("grantRole", error.message)
    return "failed"
  }

  await recordRoleChange(change, "assigned")
  return "granted"
}

/**
 * Takes a role away and ends the work that came with it. The person keeps
 * their login, messages and history. Returns false when nothing was removed.
 */
export async function revokeRole(change: RoleChange): Promise<boolean> {
  const { userId, role, chapterId } = change
  const admin = createAdminClient()

  try {
    // Before the role goes, so if this fails the removal can be tried again.
    if (role === "tutor" && chapterId) {
      await endTutoring(userId, chapterId, change.actorId)
    }

    // Every matching row, because an organization-wide role could be saved twice.
    const { data: removed } = await admin
      .from("user_roles")
      .delete()
      .match({ user_id: userId, role })
      .filter(...chapterFilter(chapterId))
      .select("id")
      .throwOnError()
    if (!removed.length) return false
  } catch (error) {
    console.error("revokeRole", error)
    return false
  }

  await Promise.all([recordRoleChange(change, "removed"), closeApplication(change)])
  return true
}

/** Ends a tutor's assignments in one chapter and clears their calendar there. */
async function endTutoring(tutorId: string, chapterId: string, actorId: string) {
  const admin = createAdminClient()
  const theirs = { tutor_user_id: tutorId, chapter_id: chapterId }
  const now = new Date().toISOString()

  const { data: ended } = await admin
    .from("student_tutor_assignments")
    .update({ status: "inactive" })
    .match({ ...theirs, status: "active" })
    .select("student_id")
    .throwOnError()
  await admin
    .from("lesson_requests")
    .update({ status: "declined", decided_by: actorId, decided_at: now })
    .match({ ...theirs, status: "pending" })
    .throwOnError()
  const { data: cancelled } = await admin
    .from("lessons")
    .update({ status: "cancelled" })
    .match({ ...theirs, status: "scheduled" })
    .gt("scheduled_start", now)
    .select("student_id, scheduled_start")
    .throwOnError()

  await tellFamilies(tutorId, ended, cancelled)
}

async function tellFamilies(
  tutorId: string,
  ended: { student_id: string }[],
  lessons: { student_id: string; scheduled_start: string }[]
) {
  const studentIds = new Set([...ended, ...lessons].map((row) => row.student_id))
  if (!studentIds.size) return

  const { data: students } = await createAdminClient()
    .from("students")
    .select("id, first_name, last_name, parent_user_id")
    .in("id", [...studentIds])
  const people = await getProfilesById([
    tutorId,
    ...(students ?? []).map((student) => student.parent_user_id),
  ])

  const tutor = people.get(tutorId)

  await Promise.all(
    (students ?? []).flatMap((student) => {
      const family = {
        tutorName: tutor?.full_name ?? "Tutor",
        parentEmail: people.get(student.parent_user_id)?.email,
        studentName: `${student.first_name} ${student.last_name}`.trim(),
      }
      return [
        sendTutoringEndedEmails(family),
        ...lessons
          .filter((lesson) => lesson.student_id === student.id)
          .map((lesson) =>
            sendLessonCancelledEmails({
              ...family,
              tutorEmail: tutor?.email,
              scheduledStart: lesson.scheduled_start,
            })
          ),
      ]
    })
  )
}

/** Moves the application behind a removed role out of the active list. */
async function closeApplication({ userId, role, chapterId }: RoleChange) {
  const isOfficerRole = role !== "tutor" && role !== "volunteer"
  let query = createAdminClient()
    .from("applicants")
    .update({ stage: "alumni" })
    .match({ converted_user_id: userId, stage: "active" })
    .match(isOfficerRole ? { type: "officer", requested_role: role } : { type: role })
  if (chapterId) query = query.eq("chapter_id", chapterId)

  const { error } = await query
  if (error) console.error("closeApplication", error.message)
}

async function recordRoleChange(
  { userId, role, chapterId, actorId }: RoleChange,
  change: "assigned" | "removed"
) {
  const member = (await getProfilesById([userId])).get(userId)
  const { error } = await createAdminClient()
    .from("audit_logs")
    .insert({
      actor_user_id: actorId,
      action: "role_changed",
      entity_type: "user_role",
      entity_id: userId,
      chapter_id: chapterId,
      summary: `${ROLE_LABELS[role]} role ${change}: ${member?.full_name ?? "a member"}`,
      metadata: { user_id: userId, role, chapter_id: chapterId, change },
    })
  if (error) console.error("recordRoleChange", error.message)
}
