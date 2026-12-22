"use server"

import { revalidatePath } from "next/cache"
import type { ActionState } from "@/lib/actions/state"
import { ALREADY_REVIEWED, moveApplicant, reviewApplicant } from "@/lib/auth/applicant-review"
import { grantRole } from "@/lib/auth/role-changes"
import { isChapterRole } from "@/lib/auth/role-rules"
import {
  sendApplicantAcceptanceEmail,
  sendApplicantRejectionEmail,
} from "@/lib/email/applicants"
import { ROLE_LABELS } from "@/types/roles"
import { routes } from "@/lib/routes"

export async function acceptAndProvisionApplicant(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const review = await reviewApplicant(formData)
  if (review.refusal !== undefined) return { message: review.refusal }

  const { applicant, role, reviewerId } = review
  if (!applicant.converted_user_id) {
    return { message: "This person no longer has a portal account, so they can't be accepted." }
  }
  const chapterId = isChapterRole(role) ? applicant.chapter_id : null
  if (isChapterRole(role) && !chapterId) {
    return { message: "This application has no chapter, so it can't be accepted." }
  }

  if (!(await moveApplicant(applicant, "applied", "active", reviewerId))) {
    return { message: ALREADY_REVIEWED }
  }

  const granted = await grantRole({
    userId: applicant.converted_user_id,
    role,
    chapterId,
    actorId: reviewerId,
  })
  if (granted === "failed") {
    await moveApplicant(applicant, "active", "applied", null)
    return { message: "We couldn't give them the role. Please try again." }
  }

  await sendApplicantAcceptanceEmail({
    to: applicant.email,
    fullName: applicant.full_name,
    applicantType: applicant.type,
    positionLabel: ROLE_LABELS[role],
    chapterName: applicant.chapters?.name,
  })

  revalidatePath(routes.portal.dashboard, "layout")
  return {
    success: true,
    message: `${applicant.full_name} now has the ${ROLE_LABELS[role]} role.`,
  }
}

export async function rejectApplicant(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const review = await reviewApplicant(formData)
  if (review.refusal !== undefined) return { message: review.refusal }

  const { applicant, reviewerId } = review
  if (!(await moveApplicant(applicant, "applied", "rejected", reviewerId))) {
    return { message: ALREADY_REVIEWED }
  }

  const email = await sendApplicantRejectionEmail({
    to: applicant.email,
    fullName: applicant.full_name,
    applicantType: applicant.type,
    chapterName: applicant.chapters?.name,
  })
  if (!email.sent) console.error("rejectApplicant email", email.reason)

  revalidatePath(routes.portal.dashboard, "layout")
  return {
    success: true,
    message: email.sent
      ? `Application rejected. We emailed ${applicant.full_name} to let them know.`
      : `Application rejected, but the email didn't send. Please tell ${applicant.full_name} yourself.`,
  }
}
