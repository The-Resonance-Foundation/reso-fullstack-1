"use server"

import { revalidatePath } from "next/cache"
import type { ActionState } from "@/lib/actions/state"
import { ALREADY_REVIEWED, moveApplicant, reviewApplicant } from "@/lib/auth/applicant-review"
import { nextApplicantStages } from "@/lib/auth/applicant-roles"
import { createAdminClient } from "@/lib/supabase/admin"
import type { ApplicantStage } from "@/types/enums"
import { routes } from "@/lib/routes"

/** Moves an application by hand. Accept and Reject have their own actions. */
export async function updateApplicantStage(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const review = await reviewApplicant(formData)
  if (review.refusal !== undefined) return { message: review.refusal }

  const { applicant, reviewerId } = review
  const stage = formData.get("stage") as ApplicantStage
  if (!nextApplicantStages(applicant.stage).includes(stage)) {
    return { message: "An application can't be moved there. Use Accept or Reject to decide it." }
  }

  if (!(await moveApplicant(applicant, applicant.stage, stage, reviewerId))) {
    return { message: ALREADY_REVIEWED }
  }

  revalidatePath(routes.portal.dashboard, "layout")
  return { success: true, message: `Application moved to ${stage}.` }
}

/** Deletes the application only. Any role it led to stays until removed. */
export async function deleteApplicant(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const review = await reviewApplicant(formData)
  if (review.refusal !== undefined) return { message: review.refusal }

  const { applicant } = review
  const { error } = await createAdminClient().from("applicants").delete().eq("id", applicant.id)
  if (error) {
    console.error("deleteApplicant", error.message)
    return { message: "We couldn't delete that application. Please try again." }
  }

  revalidatePath(routes.portal.dashboard, "layout")
  return { success: true, message: `Deleted ${applicant.full_name}'s application.` }
}
