"use server"

import { revalidatePath } from "next/cache"
import { invalidForm, type ActionState } from "@/lib/actions/state"
import { roleForApplicant } from "@/lib/auth/applicant-roles"
import { canAssignRole, isBoardAppointment, type HeldRole } from "@/lib/auth/role-rules"
import { getProfile, verifySession } from "@/lib/auth/session"
import { getActiveChapters } from "@/lib/data/chapters"
import { getProfilesById } from "@/lib/data/profiles"
import { sendNewApplicationAlertEmails } from "@/lib/email/applicants"
import { createAdminClient } from "@/lib/supabase/admin"
import { staffApplicationSchema } from "@/lib/validations/staff-applications"
import { CHAPTER_OFFICER_ROLES, ORG_ADMIN_ROLES, type AppRole } from "@/types/enums"
import { ROLE_LABELS } from "@/types/roles"
import { routes } from "@/lib/routes"

export async function submitStaffApplication(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await verifySession()

  const validated = staffApplicationSchema.safeParse({
    type: formData.get("type"),
    requestedRole: formData.get("requestedRole") || undefined,
    chapterId: formData.get("chapterId") || undefined,
    instrument: formData.get("instrument") || undefined,
    message: formData.get("message") || undefined,
  })
  if (!validated.success) return invalidForm(validated.error)

  const application = validated.data
  const chapter = (await getActiveChapters()).find(({ id }) => id === application.chapterId)
  if (application.chapterId && !chapter) {
    return { errors: { chapterId: ["That chapter isn't active. Select another one."] } }
  }

  const admin = createAdminClient()
  const { data: open } = await admin
    .from("applicants")
    .select("id")
    .match({ converted_user_id: user.id, type: application.type })
    .in("stage", ["interested", "applied"])
    .limit(1)
  const alreadyWaiting = {
    message: `You already have ${application.type === "officer" ? "an" : "a"} ${application.type} application waiting. We'll email you once it's reviewed.`,
  }
  if (open?.length) return alreadyWaiting

  const profile = await getProfile()
  const requestedRole = application.type === "officer" ? application.requestedRole : null
  const applicant = {
    type: application.type,
    requested_role: requestedRole,
    chapter_id: application.chapterId ?? null,
    full_name: profile?.full_name ?? user.email ?? "Applicant",
    email: user.email ?? "",
    phone: profile?.phone ?? null,
    instrument: application.type === "tutor" ? application.instrument : null,
    message: application.message ?? null,
    stage: "applied",
    converted_user_id: user.id,
  }
  const { error } = await admin.from("applicants").insert(applicant)
  // Sent twice at once: the database keeps one open application of each type.
  if (error?.code === "23505") return alreadyWaiting
  if (error) {
    console.error("submitStaffApplication", error.message)
    return { message: "We couldn't send your application. Please try again." }
  }

  const role = roleForApplicant(applicant)!
  await sendNewApplicationAlertEmails({
    reviewerEmails: await reviewerEmailsFor(role, applicant.chapter_id, user.id),
    applicantName: applicant.full_name,
    applicantType: applicant.type,
    positionLabel: ROLE_LABELS[role],
    chapterName: chapter?.name,
  })

  revalidatePath(routes.portal.dashboard, "layout")
  return { success: true, message: `Application sent. ${whoReviews(role, applicant.chapter_id)}` }
}

function whoReviews(role: AppRole, chapterId: string | null) {
  if (isBoardAppointment(role)) return "The board of directors will review it."
  return chapterId
    ? "Your chapter's officers will review it soon."
    : "Program administrators will review it soon."
}

/** Everyone who could accept this application, other than the applicant. */
async function reviewerEmailsFor(role: AppRole, chapterId: string | null, applicantId: string) {
  const { data } = await createAdminClient()
    .from("user_roles")
    .select("user_id, role, chapter_id")
    .eq("status", "active")
    .in("role", [...ORG_ADMIN_ROLES, ...CHAPTER_OFFICER_ROLES])
  const holders = (data ?? []) as (HeldRole & { user_id: string })[]

  // The board can accept anything, but chapters handle their own applications.
  const boardIsNeeded = !chapterId || isBoardAppointment(role)
  const reviewerIds = holders
    .filter((held) => boardIsNeeded || held.role !== "board_of_director")
    .filter((held) => held.user_id !== applicantId && canAssignRole([held], role, chapterId))
    .map((held) => held.user_id)

  const reviewers = await getProfilesById(reviewerIds)
  return [...reviewers.values()].map((reviewer) => reviewer.email)
}
