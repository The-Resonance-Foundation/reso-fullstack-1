"use server"

import { revalidatePath } from "next/cache"
import type { ActionState } from "@/lib/actions/state"
import { canReviewApplicants } from "@/lib/auth/permissions"
import { verifySession } from "@/lib/auth/session"
import { getProfilesById } from "@/lib/data/profiles"
import { sendStudentApprovalEmail, sendStudentRejectionEmail } from "@/lib/email/students"
import { createAdminClient } from "@/lib/supabase/admin"
import type { Student } from "@/types/database"
import { V1_REQUIRED_CONSENTS } from "@/types/enums"
import { routes } from "@/lib/routes"

export async function acceptStudent(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return decideStudent(formData, "active")
}

export async function rejectStudent(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return decideStudent(formData, "rejected")
}

async function decideStudent(
  formData: FormData,
  decision: "active" | "rejected"
): Promise<ActionState> {
  const reviewer = await verifySession()
  const admin = createAdminClient()

  const { data } = await admin
    .from("students")
    .select("*, chapters(name)")
    .eq("id", String(formData.get("studentId") ?? ""))
    .maybeSingle()
  const student = data as Student | null

  if (!student || !(await canReviewApplicants(student.chapter_id))) {
    return { message: "We couldn't find that student, or they aren't in a chapter you review." }
  }
  if (student.parent_user_id === reviewer.id) {
    return { message: "This is your own student. Someone else needs to review them." }
  }
  if (decision === "active" && !(await parentGaveConsent(student))) {
    return {
      message:
        "The parent hasn't agreed to all the required consents, so this student can't be accepted.",
    }
  }

  // Matching on "pending" means only one of two reviewers can decide.
  const { data: decided, error } = await admin
    .from("students")
    .update({
      status: decision,
      reviewed_by: reviewer.id,
      reviewed_at: new Date().toISOString(),
    })
    .match({ id: student.id, status: "pending" })
    .select("id")
  if (error) {
    console.error("decideStudent", error.message)
    return { message: "We couldn't save your decision. Please try again." }
  }
  if (!decided.length) return { message: "Someone has already reviewed this student." }

  revalidatePath(routes.portal.dashboard, "layout")
  const outcome = decision === "active" ? "accepted" : "rejected"
  const name = `${student.first_name} ${student.last_name}`.trim()
  return {
    success: true,
    message: (await emailParent(student, name, decision))
      ? `${name} was ${outcome}. We emailed their parent.`
      : `${name} was ${outcome}, but the email to their parent didn't send. Please tell them yourself.`,
  }
}

async function parentGaveConsent(student: Student) {
  const { data } = await createAdminClient()
    .from("guardian_consents")
    .select("consent_type")
    .match({ student_id: student.id, signed_by_user_id: student.parent_user_id })
  const given = (data ?? []).map((consent) => consent.consent_type)
  return V1_REQUIRED_CONSENTS.every((consent) => given.includes(consent))
}

async function emailParent(student: Student, studentName: string, decision: "active" | "rejected") {
  const parent = (await getProfilesById([student.parent_user_id])).get(student.parent_user_id)
  if (!parent?.email) return false

  const send = decision === "active" ? sendStudentApprovalEmail : sendStudentRejectionEmail
  const result = await send({
    to: parent.email,
    studentName,
    chapterName: student.chapters?.name,
  })
  return result?.sent ?? false
}
