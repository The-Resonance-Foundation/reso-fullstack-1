"use server"

import { revalidatePath } from "next/cache"
import { invalidForm, type ActionState } from "@/lib/actions/state"
import { verifySession } from "@/lib/auth/session"
import { getParentChapterOptions } from "@/lib/data/families"
import { splitStudentName } from "@/lib/students/name"
import { createAdminClient } from "@/lib/supabase/admin"
import { addStudentSchema } from "@/lib/validations/students"
import { V1_REQUIRED_CONSENTS } from "@/types/enums"
import { routes } from "@/lib/routes"

const COULD_NOT_ADD = "We couldn't add your student. Please try again."

export async function addStudent(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const parent = await verifySession()

  const validated = addStudentSchema.safeParse({
    studentName: formData.get("studentName"),
    chapterId: formData.get("chapterId"),
    instrument: formData.get("instrument"),
    skillLevel: formData.get("skillLevel") || undefined,
    consentsAccepted: formData.get("consentsAccepted"),
  })
  if (!validated.success) return invalidForm(validated.error)

  const { studentName, chapterId, instrument, skillLevel } = validated.data
  const chapters = await getParentChapterOptions()
  if (!chapters.some((chapter) => chapter.id === chapterId)) {
    return { message: "You can only add students in a chapter your parent account belongs to." }
  }

  const admin = createAdminClient()
  const { data: student, error } = await admin
    .from("students")
    .insert({
      ...splitStudentName(studentName),
      parent_user_id: parent.id,
      chapter_id: chapterId,
      instrument,
      skill_level: skillLevel ?? null,
      status: "pending",
    })
    .select("id")
    .single()
  if (error) {
    console.error("addStudent", error.message)
    return { message: COULD_NOT_ADD }
  }

  const { error: consentError } = await admin.from("guardian_consents").insert(
    V1_REQUIRED_CONSENTS.map((consent_type) => ({
      student_id: student.id,
      consent_type,
      signed_by_user_id: parent.id,
    }))
  )
  if (consentError) {
    console.error("addStudent consents", consentError.message)
    await admin.from("students").delete().eq("id", student.id)
    return { message: COULD_NOT_ADD }
  }

  revalidatePath(routes.portal.dashboard, "layout")
  return {
    success: true,
    message: `We sent ${studentName}'s enrollment to your chapter for review.`,
  }
}
