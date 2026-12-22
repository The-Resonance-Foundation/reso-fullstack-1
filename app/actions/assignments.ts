"use server"

import { invalidForm, type ActionState } from "@/lib/actions/state"
import { isParentAccount, runsChapter, tutorsInChapter } from "@/lib/auth/permissions"
import { verifySession } from "@/lib/auth/session"
import { isActiveTutorOf } from "@/lib/lessons/access"
import { revalidateTutorStudentPaths } from "@/lib/portal/revalidate"
import { createAdminClient } from "@/lib/supabase/admin"
import { assignmentSchema, updateAssignmentStatusSchema } from "@/lib/validations/lessons"

export async function createAssignment(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const validated = assignmentSchema.safeParse({
    studentId: formData.get("studentId"),
    title: formData.get("title"),
    description: formData.get("description") || undefined,
    dueDate: formData.get("dueDate") || undefined,
  })
  if (!validated.success) return invalidForm(validated.error)

  const user = await verifySession()
  const { studentId, title, description, dueDate } = validated.data
  const admin = createAdminClient()
  const { data: student } = await admin
    .from("students")
    .select("id, chapter_id")
    .eq("id", studentId)
    .eq("status", "active")
    .maybeSingle()
  if (!student || !(await isActiveTutorOf(user.id, student))) {
    return { message: "You can only give homework to your own students." }
  }

  const { error } = await admin.from("assignments").insert({
    student_id: studentId,
    tutor_user_id: user.id,
    title,
    description: description ?? null,
    due_date: dueDate ?? null,
    status: "assigned",
  })
  if (error) {
    console.error("createAssignment", error.message)
    return { message: "We couldn't create the assignment. Please try again." }
  }

  revalidateTutorStudentPaths(studentId)
  return { success: true, message: "Assignment created." }
}

/** Families hand work in; the tutor and chapter leaders can set any status. */
export async function updateAssignmentStatus(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const validated = updateAssignmentStatusSchema.safeParse({
    assignmentId: formData.get("assignmentId"),
    status: formData.get("status"),
  })
  if (!validated.success) return invalidForm(validated.error)

  const user = await verifySession()
  const { assignmentId, status } = validated.data
  const admin = createAdminClient()
  const { data: assignment } = await admin
    .from("assignments")
    .select("status, student_id, tutor_user_id")
    .eq("id", assignmentId)
    .maybeSingle()
  if (!assignment) return { message: "That assignment could not be found." }

  const { data: student } = await admin
    .from("students")
    .select("chapter_id, parent_user_id")
    .eq("id", assignment.student_id)
    .maybeSingle()
  if (!student) return { message: "That assignment could not be found." }

  const isStaff =
    (assignment.tutor_user_id === user.id && (await tutorsInChapter(student.chapter_id))) ||
    (await runsChapter(student.chapter_id))
  const isParent = student.parent_user_id === user.id && (await isParentAccount())

  if (!isStaff && !isParent) return { message: "You can't change this assignment." }
  if (!isStaff && !(assignment.status === "assigned" && status === "submitted")) {
    return { message: "You can mark homework submitted once. The tutor does the rest." }
  }

  const { data, error } = await admin
    .from("assignments")
    .update({ status })
    .eq("id", assignmentId)
    .eq("status", assignment.status)
    .select("id")
  if (error) {
    console.error("updateAssignmentStatus", error.message)
    return { message: "We couldn't update the assignment. Please try again." }
  }
  if (!data.length) {
    return { message: "Someone else just changed this assignment. Refresh to see the latest." }
  }

  revalidateTutorStudentPaths(assignment.student_id)
  return {
    success: true,
    message: status === "submitted" ? "Marked submitted." : "Assignment updated.",
  }
}
