import "server-only"

import { sendLessonReminderEmails } from "@/lib/email/lessons"
import { dayRange } from "@/lib/reminders/days"
import {
  activeRolesByUser,
  profilesById,
  rows,
  sendInBatches,
  type Admin,
} from "@/lib/reminders/shared"

/** Lessons still ahead today, to the tutor and the family. */
export async function sendLessonReminders(admin: Admin, today: string, now: Date) {
  const lessons = await rows(
    admin
      .from("lessons")
      .select("id, chapter_id, tutor_user_id, student_id, scheduled_start, location")
      .eq("status", "scheduled")
      .gte("scheduled_start", now.toISOString())
      .lt("scheduled_start", dayRange(today).to)
  )
  if (!lessons.length) return { sent: 0, failed: 0 }

  const students = await rows(
    admin
      .from("students")
      .select("id, first_name, last_name, parent_user_id")
      .eq("status", "active")
      .in("id", lessons.map((l) => l.student_id))
  )
  const tutorIds = lessons.flatMap((l) => l.tutor_user_id ?? [])
  const [roles, profiles] = await Promise.all([
    activeRolesByUser(admin, tutorIds),
    profilesById(admin, [...tutorIds, ...students.map((s) => s.parent_user_id)]),
  ])

  const reminders = lessons.flatMap((lesson) => {
    const student = students.find((s) => s.id === lesson.student_id)
    const tutorId: string | null = lesson.tutor_user_id
    const stillTeaches = roles
      .get(tutorId ?? "")
      ?.some((r) => r.role === "tutor" && r.chapter_id === lesson.chapter_id)
    return student && tutorId && stillTeaches ? [{ lesson, student, tutorId }] : []
  })
  return sendInBatches(reminders, ({ lesson, student, tutorId }) =>
    sendLessonReminderEmails({
      tutorEmail: profiles.get(tutorId)?.email,
      tutorName: profiles.get(tutorId)?.full_name ?? "your tutor",
      parentEmail: profiles.get(student.parent_user_id)?.email,
      studentName: `${student.first_name} ${student.last_name}`,
      scheduledStart: lesson.scheduled_start,
      location: lesson.location,
      idempotencyKey: `lesson-reminder/${lesson.id}`,
    })
  )
}
