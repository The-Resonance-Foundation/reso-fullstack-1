import "server-only"

import { sendPracticeNudgeEmail } from "@/lib/email/practice"
import { addDays, isNudgeDay } from "@/lib/reminders/days"
import { profilesById, rows, sendInBatches, type Admin } from "@/lib/reminders/shared"

/** Mondays: families where no student has logged practice in the past 7 days. */
export async function sendPracticeNudges(admin: Admin, today: string) {
  if (!isNudgeDay(today)) return { sent: 0, failed: 0 }

  const [students, logs] = await Promise.all([
    rows(
      admin
        .from("students")
        .select("id, first_name, last_name, parent_user_id")
        .eq("status", "active")
    ),
    rows(
      admin.from("practice_logs").select("student_id").gte("practiced_on", addDays(today, -7))
    ),
  ])
  const practiced = new Set(logs.map((l) => l.student_id))
  const practicingFamilies = new Set(
    students.filter((s) => practiced.has(s.id)).map((s) => s.parent_user_id)
  )

  const quiet = new Map<string, string[]>()
  for (const student of students) {
    if (practicingFamilies.has(student.parent_user_id)) continue
    const names = quiet.get(student.parent_user_id) ?? []
    quiet.set(student.parent_user_id, [...names, `${student.first_name} ${student.last_name}`])
  }

  const profiles = await profilesById(admin, [...quiet.keys()])
  return sendInBatches([...quiet], async ([parentId, studentNames]) => [
    await sendPracticeNudgeEmail({
      to: profiles.get(parentId)?.email,
      studentNames,
      idempotencyKey: `practice-nudge/${today}/${parentId}`,
    }),
  ])
}
