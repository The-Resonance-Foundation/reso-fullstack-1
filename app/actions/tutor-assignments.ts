"use server"

import { revalidatePath } from "next/cache"
import { invalidForm, type ActionState } from "@/lib/actions/state"
import { canReviewApplicants } from "@/lib/auth/permissions"
import { verifySession } from "@/lib/auth/session"
import { getProfilesById } from "@/lib/data/profiles"
import { sendTutorAssignmentEmails, sendTutoringEndedEmails } from "@/lib/email/students"
import { ensureTutorStudentConversation } from "@/lib/messaging/ensure-conversation"
import { createAdminClient } from "@/lib/supabase/admin"
import { tutorAssignmentSchema } from "@/lib/validations/lessons"
import type { Student } from "@/types/database"
import { routes } from "@/lib/routes"

export async function assignTutorToStudent(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await verifySession()

  const validated = tutorAssignmentSchema.safeParse({
    studentId: formData.get("studentId"),
    tutorUserId: formData.get("tutorUserId"),
  })
  if (!validated.success) return invalidForm(validated.error)

  const { studentId, tutorUserId } = validated.data
  const admin = createAdminClient()

  const { data } = await admin
    .from("students")
    .select("*, chapters(name)")
    .eq("id", studentId)
    .maybeSingle()
  const student = data as Student | null
  if (!student || !(await canReviewApplicants(student.chapter_id))) {
    return { message: "We couldn't find that student, or they aren't in a chapter you run." }
  }
  if (student.status !== "active") {
    return { message: "Only active students can have a tutor." }
  }

  const { data: tutorRoles } = await admin
    .from("user_roles")
    .select("id")
    .match({
      user_id: tutorUserId,
      role: "tutor",
      chapter_id: student.chapter_id,
      status: "active",
    })
  if (!tutorRoles?.length) {
    return { message: "That tutor isn't active in this student's chapter." }
  }

  const { data: current } = await admin
    .from("student_tutor_assignments")
    .select("id, tutor_user_id")
    .match({ student_id: studentId, status: "active" })
  if (current?.some((assignment) => assignment.tutor_user_id === tutorUserId)) {
    return { message: "This tutor is already assigned to this student." }
  }

  const { error } = await admin.from("student_tutor_assignments").upsert(
    {
      student_id: studentId,
      tutor_user_id: tutorUserId,
      chapter_id: student.chapter_id,
      status: "active",
      assigned_by: user.id,
    },
    { onConflict: "student_id,tutor_user_id" }
  )
  if (error) {
    console.error("assignTutorToStudent", error.message)
    return { message: "We couldn't assign the tutor. Please try again." }
  }

  // A student has one tutor at a time, so the new one replaces the old.
  const { error: endError } = await admin
    .from("student_tutor_assignments")
    .update({ status: "inactive" })
    .match({ student_id: studentId, status: "active" })
    .neq("tutor_user_id", tutorUserId)
  if (endError) console.error("assignTutorToStudent end previous", endError.message)

  const previousTutorIds = endError ? [] : (current ?? []).map((row) => row.tutor_user_id)
  const [conversation, people] = await Promise.all([
    ensureTutorStudentConversation({
      studentId,
      tutorUserId,
      chapterId: student.chapter_id,
    }),
    getProfilesById([tutorUserId, student.parent_user_id, ...previousTutorIds]),
  ])
  const studentName = `${student.first_name} ${student.last_name}`.trim()
  await Promise.all([
    sendTutorAssignmentEmails({
      tutorEmail: people.get(tutorUserId)?.email,
      tutorName: people.get(tutorUserId)?.full_name ?? "Tutor",
      parentEmail: people.get(student.parent_user_id)?.email,
      studentName,
      chapterName: student.chapters?.name,
    }),
    ...previousTutorIds.map((id) =>
      sendTutoringEndedEmails({
        tutorEmail: people.get(id)?.email,
        tutorName: people.get(id)?.full_name ?? "Tutor",
        studentName,
      })
    ),
  ])

  revalidatePath(routes.portal.dashboard, "layout")
  if (endError) {
    return {
      success: true,
      message: "Tutor assigned, but the previous tutor is still on the list. Please end that assignment.",
    }
  }
  if (conversation.error) {
    console.error("ensureTutorStudentConversation", conversation.error)
    return {
      success: true,
      message: "Tutor assigned, but we couldn't start their message thread with the family.",
    }
  }
  return {
    success: true,
    message: current?.length ? "Tutor assigned in place of the previous one." : "Tutor assigned.",
  }
}

export async function removeTutorAssignment(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  await verifySession()
  const admin = createAdminClient()

  const { data: assignment } = await admin
    .from("student_tutor_assignments")
    .select("id, chapter_id, tutor_user_id, students(first_name, last_name, parent_user_id)")
    .eq("id", String(formData.get("id") ?? ""))
    .maybeSingle<{
      id: string
      chapter_id: string
      tutor_user_id: string
      students: Pick<Student, "first_name" | "last_name" | "parent_user_id">
    }>()
  if (!assignment || !(await canReviewApplicants(assignment.chapter_id))) {
    return { message: "We couldn't find that assignment, or it isn't in a chapter you run." }
  }

  const { data: ended, error } = await admin
    .from("student_tutor_assignments")
    .update({ status: "inactive" })
    .match({ id: assignment.id, status: "active" })
    .select("id")
  if (error) {
    console.error("removeTutorAssignment", error.message)
    return { message: "We couldn't end this assignment. Please try again." }
  }
  if (!ended.length) return { message: "This assignment has already ended." }

  const { tutor_user_id: tutorId, students: student } = assignment
  const people = await getProfilesById([tutorId, student.parent_user_id])
  await sendTutoringEndedEmails({
    tutorEmail: people.get(tutorId)?.email,
    tutorName: people.get(tutorId)?.full_name ?? "Tutor",
    parentEmail: people.get(student.parent_user_id)?.email,
    studentName: `${student.first_name} ${student.last_name}`.trim(),
  })

  revalidatePath(routes.portal.dashboard, "layout")
  return {
    success: true,
    message: "Assignment ended. Lessons already on the calendar stay there until someone cancels them.",
  }
}
