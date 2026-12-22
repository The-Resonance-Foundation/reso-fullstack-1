import "server-only"

import { createAdminClient } from "@/lib/supabase/admin"

/** Assigned to the student, and still a tutor in the student's chapter. */
export async function isActiveTutorOf(
  tutorUserId: string,
  student: { id: string; chapter_id: string }
) {
  const admin = createAdminClient()
  const [assignment, role] = await Promise.all([
    admin
      .from("student_tutor_assignments")
      .select("id")
      .eq("student_id", student.id)
      .eq("tutor_user_id", tutorUserId)
      .eq("chapter_id", student.chapter_id)
      .eq("status", "active")
      .maybeSingle(),
    admin
      .from("user_roles")
      .select("id")
      .eq("user_id", tutorUserId)
      .eq("role", "tutor")
      .eq("chapter_id", student.chapter_id)
      .eq("status", "active")
      .maybeSingle(),
  ])
  return Boolean(assignment.data && role.data)
}

/** Why this time won't work for the tutor or the student. Null when it's free. */
export async function findScheduleConflict({
  tutorUserId,
  studentId,
  start,
  end,
}: {
  tutorUserId: string
  studentId: string
  start: string
  end: string
}): Promise<string | null> {
  const { data, error } = await createAdminClient()
    .from("lessons")
    .select("tutor_user_id")
    .eq("status", "scheduled")
    .lt("scheduled_start", end)
    .gt("scheduled_end", start)
    .or(`tutor_user_id.eq.${tutorUserId},student_id.eq.${studentId}`)
    .limit(1)

  if (error) {
    console.error("findScheduleConflict", error.message)
    return "We couldn't check the schedule. Please try again."
  }
  if (!data.length) return null
  return data[0].tutor_user_id === tutorUserId
    ? "The tutor already has a lesson at that time. Pick another time."
    : "The student already has a lesson at that time. Pick another time."
}
