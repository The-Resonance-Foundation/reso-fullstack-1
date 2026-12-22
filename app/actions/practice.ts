"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"
import { invalidForm, type ActionState } from "@/lib/actions/state"
import { isParentAccount } from "@/lib/auth/permissions"
import { verifySession, type SessionUser } from "@/lib/auth/session"
import { sendPracticeMilestoneEmail } from "@/lib/email/practice"
import { streakEndingOn } from "@/lib/practice/streak"
import { getServerClientOrThrow } from "@/lib/supabase/server"
import { practiceLogSchema } from "@/lib/validations/lessons"
import type { Student } from "@/types/database"
import { routes } from "@/lib/routes"

const STREAK_MILESTONES = [7, 30, 100]

export async function addPracticeLog(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const validated = practiceLogSchema.safeParse({
    studentId: formData.get("studentId"),
    minutes: formData.get("minutes"),
    practicedOn: formData.get("practicedOn"),
    notes: formData.get("notes") || undefined,
  })
  if (!validated.success) return invalidForm(validated.error)

  const user = await verifySession()
  const { studentId, minutes, practicedOn, notes } = validated.data
  const supabase = await getServerClientOrThrow()
  const { data: student } = await supabase
    .from("students")
    .select("id, first_name, last_name")
    .eq("id", studentId)
    .eq("parent_user_id", user.id)
    .eq("status", "active")
    .maybeSingle()
  if (!student || !(await isParentAccount())) {
    return { message: "You can only log practice for your own active students." }
  }

  const { error } = await supabase.from("practice_logs").insert({
    student_id: studentId,
    minutes,
    practiced_on: practicedOn,
    notes: notes ?? null,
    logged_by: user.id,
  })
  if (error) {
    console.error("addPracticeLog", error.message)
    return { message: "We couldn't save the practice. Please try again." }
  }

  await celebrateStreak(user, student, practicedOn)
  revalidatePractice()
  return { success: true, message: "Practice logged." }
}

export async function deletePracticeLog(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const id = z.uuid().safeParse(formData.get("id"))
  if (!id.success) return { message: "That entry could not be found." }

  const user = await verifySession()
  const supabase = await getServerClientOrThrow()
  const { data, error } = await supabase
    .from("practice_logs")
    .delete()
    .eq("id", id.data)
    .eq("logged_by", user.id)
    .select("id")
  if (error) {
    console.error("deletePracticeLog", error.message)
    return { message: "We couldn't remove that entry. Please try again." }
  }
  if (!data.length) return { message: "That entry was already removed." }

  revalidatePractice()
  return { success: true, message: "Practice entry removed." }
}

/** Emails the parent when today's practice brings a streak to a milestone. */
async function celebrateStreak(
  user: SessionUser,
  student: Pick<Student, "id" | "first_name" | "last_name">,
  practicedOn: string
) {
  const supabase = await getServerClientOrThrow()
  const { data } = await supabase
    .from("practice_logs")
    .select("practiced_on")
    .eq("student_id", student.id)
    .lte("practiced_on", practicedOn)
    .order("practiced_on", { ascending: false })
    .limit(1000)
  const days = (data ?? []).map((log) => log.practiced_on)

  // A second entry on the same day doesn't make the streak longer.
  const firstThatDay = days.filter((day) => day === practicedOn).length === 1
  const streak = streakEndingOn(practicedOn, days)
  if (!firstThatDay || !STREAK_MILESTONES.includes(streak)) return

  await sendPracticeMilestoneEmail({
    to: user.email,
    studentName: `${student.first_name} ${student.last_name}`,
    streak,
  })
}

function revalidatePractice() {
  revalidatePath(routes.portal.practice)
  revalidatePath(routes.portal.dashboard)
}
