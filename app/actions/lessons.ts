"use server"

import { invalidForm, type ActionState } from "@/lib/actions/state"
import { runsChapter, tutorsInChapter } from "@/lib/auth/permissions"
import { verifySession } from "@/lib/auth/session"
import { getProfilesById } from "@/lib/data/profiles"
import { sendLessonCancelledEmails } from "@/lib/email/lessons"
import { findScheduleConflict, isActiveTutorOf } from "@/lib/lessons/access"
import { revalidateTutorStudentPaths } from "@/lib/portal/revalidate"
import { createAdminClient } from "@/lib/supabase/admin"
import {
  lessonLogSchema,
  scheduleLessonSchema,
  updateLessonStatusSchema,
} from "@/lib/validations/lessons"
import type { Lesson } from "@/types/database"

const NOT_YOUR_LESSON = "Only the lesson's tutor or a chapter leader can change this lesson."
const NOT_SCHEDULED = "This lesson was already completed or cancelled. Refresh to see the latest."
const NOT_STARTED = "This lesson hasn't started yet. Try again once it has."

export async function scheduleLesson(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const validated = scheduleLessonSchema.safeParse({
    studentId: formData.get("studentId"),
    tutorUserId: formData.get("tutorUserId") || undefined,
    scheduledStart: formData.get("scheduledStart"),
    scheduledEnd: formData.get("scheduledEnd"),
    location: formData.get("location") || undefined,
    meetingLink: formData.get("meetingLink") || undefined,
  })
  if (!validated.success) return invalidForm(validated.error)

  const user = await verifySession()
  const { studentId, tutorUserId = user.id, location, meetingLink } = validated.data
  const start = validated.data.scheduledStart.toISOString()
  const end = validated.data.scheduledEnd.toISOString()

  const admin = createAdminClient()
  const { data: student } = await admin
    .from("students")
    .select("id, chapter_id")
    .eq("id", studentId)
    .eq("status", "active")
    .maybeSingle()

  const allowed =
    student && (tutorUserId === user.id || (await runsChapter(student.chapter_id)))
  if (!allowed || !(await isActiveTutorOf(tutorUserId, student))) {
    return { message: "Lessons can only be scheduled between a student and their own tutor." }
  }

  const conflict = await findScheduleConflict({ tutorUserId, studentId, start, end })
  if (conflict) return { message: conflict }

  const { error } = await admin.from("lessons").insert({
    chapter_id: student.chapter_id,
    tutor_user_id: tutorUserId,
    student_id: studentId,
    scheduled_start: start,
    scheduled_end: end,
    location: location ?? null,
    meeting_link: meetingLink ?? null,
    created_by: user.id,
    status: "scheduled",
  })
  if (error) {
    console.error("scheduleLesson", error.message)
    return { message: "We couldn't schedule the lesson. Please try again." }
  }

  revalidateTutorStudentPaths(studentId)
  return { success: true, message: "Lesson scheduled." }
}

/** Saves what happened in a lesson and marks it completed. */
export async function logLesson(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const validated = lessonLogSchema.safeParse({
    lessonId: formData.get("lessonId"),
    attendance: formData.get("attendance"),
    topicsCovered: formData.get("topicsCovered") || undefined,
    tutorNotes: formData.get("tutorNotes") || undefined,
  })
  if (!validated.success) return invalidForm(validated.error)

  const user = await verifySession()
  const lesson = await getLessonToManage(validated.data.lessonId, user.id)
  if (!lesson) return { message: NOT_YOUR_LESSON }
  if (!hasStarted(lesson)) return { message: NOT_STARTED }
  if (!(await moveLesson(lesson.id, "scheduled", "completed"))) return { message: NOT_SCHEDULED }

  const { error } = await createAdminClient().from("lesson_logs").upsert(
    {
      lesson_id: lesson.id,
      attendance: validated.data.attendance,
      topics_covered: validated.data.topicsCovered ?? null,
      tutor_notes: validated.data.tutorNotes ?? null,
      created_by: user.id,
    },
    { onConflict: "lesson_id" }
  )
  if (error) {
    console.error("logLesson", error.message)
    await moveLesson(lesson.id, "completed", "scheduled")
    return { message: "We couldn't save the lesson log. Please try again." }
  }

  revalidateTutorStudentPaths(lesson.student_id)
  return { success: true, message: "Lesson log saved." }
}

export async function updateLessonStatus(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const validated = updateLessonStatusSchema.safeParse({
    lessonId: formData.get("lessonId"),
    status: formData.get("status"),
  })
  if (!validated.success) return invalidForm(validated.error)

  const user = await verifySession()
  const { status } = validated.data
  const lesson = await getLessonToManage(validated.data.lessonId, user.id)
  if (!lesson) return { message: NOT_YOUR_LESSON }
  if (status !== "cancelled" && !hasStarted(lesson)) return { message: NOT_STARTED }
  if (!(await moveLesson(lesson.id, "scheduled", status))) return { message: NOT_SCHEDULED }

  if (status === "cancelled" && !hasStarted(lesson)) await emailCancellation(lesson)

  revalidateTutorStudentPaths(lesson.student_id)
  return {
    success: true,
    message: status === "cancelled" ? "Lesson cancelled." : "Lesson updated.",
  }
}

type ManagedLesson = Pick<
  Lesson,
  "id" | "chapter_id" | "student_id" | "tutor_user_id" | "scheduled_start"
>

/** The lesson, if this member teaches it or runs its chapter. */
async function getLessonToManage(
  lessonId: string,
  userId: string
): Promise<ManagedLesson | null> {
  const { data: lesson } = await createAdminClient()
    .from("lessons")
    .select("id, chapter_id, student_id, tutor_user_id, scheduled_start")
    .eq("id", lessonId)
    .maybeSingle()
  if (!lesson) return null

  const teaches =
    lesson.tutor_user_id === userId && (await tutorsInChapter(lesson.chapter_id))
  return teaches || (await runsChapter(lesson.chapter_id)) ? lesson : null
}

const hasStarted = (lesson: ManagedLesson) =>
  new Date(lesson.scheduled_start).getTime() <= Date.now()

/** False when the lesson was no longer in the status we expected. */
async function moveLesson(id: string, from: Lesson["status"], to: Lesson["status"]) {
  const { data, error } = await createAdminClient()
    .from("lessons")
    .update({ status: to })
    .eq("id", id)
    .eq("status", from)
    .select("id")
  if (error) console.error("moveLesson", error.message)
  return Boolean(data?.length)
}

async function emailCancellation(lesson: ManagedLesson) {
  try {
    const { data: student } = await createAdminClient()
      .from("students")
      .select("first_name, last_name, parent_user_id")
      .eq("id", lesson.student_id)
      .single()
    if (!student) return

    const people = await getProfilesById([lesson.tutor_user_id, student.parent_user_id])
    const tutor = people.get(lesson.tutor_user_id ?? "")
    const parent = people.get(student.parent_user_id)

    await sendLessonCancelledEmails({
      tutorEmail: tutor?.email,
      tutorName: tutor?.full_name ?? "there",
      parentEmail: parent?.email,
      studentName: `${student.first_name} ${student.last_name}`,
      scheduledStart: lesson.scheduled_start,
    })
  } catch (error) {
    console.error("emailCancellation", error)
  }
}
