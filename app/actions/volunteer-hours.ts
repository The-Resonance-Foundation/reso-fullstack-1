"use server"

import { z } from "zod"
import type { ActionState } from "@/lib/actions/state"
import { canApproveVolunteerHours, canLogVolunteerHours } from "@/lib/auth/permissions"
import { verifySession } from "@/lib/auth/session"
import { sendHoursRejectedEmail } from "@/lib/email/volunteer"
import { formatDateOnly } from "@/lib/format/date"
import { UnprintableNameError } from "@/lib/pdf/printable"
import { revalidateVolunteerPaths } from "@/lib/portal/revalidate"
import { createAdminClient } from "@/lib/supabase/admin"
import { getServerClientOrThrow } from "@/lib/supabase/server"
import {
  approveVolunteerHoursSchema,
  MAX_HOURS_PER_DAY,
  rejectVolunteerHoursSchema,
  volunteerHourSchema,
  volunteerHourUpdateSchema,
} from "@/lib/validations/volunteer-hours"
import { issueCertificates, type CertificateScope } from "@/lib/volunteer/certificates"
import { sumVolunteerHours } from "@/lib/volunteer/totals"
import type { VolunteerHour } from "@/types/database"

const TRY_AGAIN = "Something went wrong on our side. Please try again."
const NO_LONGER_PENDING = "This entry was already reviewed or removed. Refresh the page."

const fieldErrors = (error: z.ZodError): ActionState => ({
  errors: z.flattenError(error).fieldErrors,
})

function failed(step: string, error: unknown): ActionState {
  console.error(`volunteer hours: ${step}`, error)
  return { message: TRY_AGAIN }
}

/** Refuses an entry that would put more than 24 hours on one day. */
async function checkDailyTotal(
  userId: string,
  entry: { id?: string; hours: number; activityDate: string }
): Promise<ActionState> {
  const supabase = await getServerClientOrThrow()
  const { data, error } = await supabase
    .from("volunteer_hours")
    .select("id, hours")
    .eq("user_id", userId)
    .eq("activity_date", entry.activityDate)
    .neq("status", "rejected")
  if (error) return failed("daily total", error)

  const logged = sumVolunteerHours(data.filter((row) => row.id !== entry.id))
  if (logged + entry.hours <= MAX_HOURS_PER_DAY) return undefined
  return {
    errors: {
      hours: [
        `You already logged ${logged} hours on ${formatDateOnly(entry.activityDate)}. A day can't go over 24.`,
      ],
    },
  }
}

export async function submitVolunteerHours(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await verifySession()
  const parsed = volunteerHourSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return fieldErrors(parsed.error)

  const entry = parsed.data
  const chapterId = entry.chapterId === "org" ? null : entry.chapterId
  if (!(await canLogVolunteerHours(chapterId))) {
    return { message: "You can only log hours for a chapter you tutor or volunteer in." }
  }
  const overLimit = await checkDailyTotal(user.id, entry)
  if (overLimit) return overLimit

  const supabase = await getServerClientOrThrow()
  const { error } = await supabase.from("volunteer_hours").insert({
    user_id: user.id,
    chapter_id: chapterId,
    category: entry.category,
    hours: entry.hours,
    activity_date: entry.activityDate,
    description: entry.description || null,
    status: "pending",
  })
  if (error) return failed("submit", error)

  revalidateVolunteerPaths()
  return { success: true, message: "Hours sent for approval." }
}

export async function updatePendingVolunteerHours(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await verifySession()
  const parsed = volunteerHourUpdateSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return fieldErrors(parsed.error)

  const entry = parsed.data
  const overLimit = await checkDailyTotal(user.id, entry)
  if (overLimit) return overLimit

  const supabase = await getServerClientOrThrow()
  const { data, error } = await supabase
    .from("volunteer_hours")
    .update({
      category: entry.category,
      hours: entry.hours,
      activity_date: entry.activityDate,
      description: entry.description || null,
    })
    .eq("id", entry.id)
    .eq("user_id", user.id)
    .eq("status", "pending")
    .select("id")
  if (error) return failed("update", error)
  if (!data.length) return { message: NO_LONGER_PENDING }

  revalidateVolunteerPaths()
  return { success: true, message: "Entry updated." }
}

export async function deletePendingVolunteerHours(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await verifySession()
  const id = z.uuid().safeParse(formData.get("id"))
  if (!id.success) return { message: NO_LONGER_PENDING }

  const supabase = await getServerClientOrThrow()
  const { data, error } = await supabase
    .from("volunteer_hours")
    .delete()
    .eq("id", id.data)
    .eq("user_id", user.id)
    .eq("status", "pending")
    .select("id")
  if (error) return failed("delete", error)
  if (!data.length) return { message: NO_LONGER_PENDING }

  revalidateVolunteerPaths()
  return { success: true, message: "Entry removed." }
}

/** Brings certificates up to date. Returns what went wrong, or null. */
async function tryIssueCertificates(scope: CertificateScope, issuerId: string) {
  try {
    await issueCertificates(scope, issuerId)
    return null
  } catch (error) {
    if (error instanceof UnprintableNameError) return error.message
    console.error("certificate failed", scope, error)
    return "The certificate could not be made. You can try it again from this page."
  }
}

export async function approveVolunteerHours(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await verifySession()
  const parsed = approveVolunteerHoursSchema.safeParse({
    hourIds: formData.getAll("hourIds"),
    totalHours: formData.get("totalHours"),
  })
  if (!parsed.success) return { message: parsed.error.issues[0].message }

  const admin = createAdminClient()
  const { data: rows, error } = await admin
    .from("volunteer_hours")
    .select("id, user_id, chapter_id, hours")
    .in("id", parsed.data.hourIds)
  if (error) return failed("load for approval", error)
  if (!rows.length) return { message: NO_LONGER_PENDING }

  const { user_id: userId, chapter_id: chapterId } = rows[0]
  if (rows.some((row) => row.user_id !== userId || row.chapter_id !== chapterId)) {
    return { message: "Approve one volunteer and chapter at a time." }
  }
  if (!(await canApproveVolunteerHours(chapterId))) {
    return { message: "You can't approve hours for this chapter." }
  }
  if (userId === user.id) {
    return { message: "Someone else has to approve your own hours." }
  }
  if (sumVolunteerHours(rows) !== parsed.data.totalHours) {
    return { message: "These hours have changed since you opened the page. Refresh and check them again." }
  }

  const { data: approved, error: approveError } = await admin
    .from("volunteer_hours")
    .update({
      status: "approved",
      approved_by: user.id,
      approved_at: new Date().toISOString(),
    })
    .in("id", rows.map((row) => row.id))
    .eq("status", "pending")
    .select("id")
  if (approveError) return failed("approve", approveError)
  if (!approved.length) return { message: NO_LONGER_PENDING }

  const problem = await tryIssueCertificates({ userId, chapterId }, user.id)
  revalidateVolunteerPaths()
  if (problem) return { message: `The hours are approved. ${problem}` }

  const skipped = parsed.data.hourIds.length - approved.length
  return {
    success: true,
    message: skipped
      ? `Approved ${approved.length} and issued the certificate. ${skipped} had already been reviewed or removed.`
      : "Hours approved and certificate issued.",
  }
}

const certificateScopeSchema = z.object({
  userId: z.uuid(),
  chapterId: z.union([z.uuid(), z.literal("org")]),
})

/** For approved hours whose certificate failed the first time. */
export async function retryCertificates(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await verifySession()
  const parsed = certificateScopeSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { message: TRY_AGAIN }

  const { userId } = parsed.data
  const chapterId = parsed.data.chapterId === "org" ? null : parsed.data.chapterId
  if (!(await canApproveVolunteerHours(chapterId))) {
    return { message: "You can't issue certificates for this chapter." }
  }
  if (userId === user.id) {
    return { message: "Someone else has to issue your own certificate." }
  }

  const problem = await tryIssueCertificates({ userId, chapterId }, user.id)
  revalidateVolunteerPaths()
  return problem ? { message: problem } : { success: true, message: "Certificate issued." }
}

async function emailRejection(entry: VolunteerHour) {
  const { data: profile } = await createAdminClient()
    .from("profiles")
    .select("full_name, email")
    .eq("id", entry.user_id)
    .maybeSingle()
  await sendHoursRejectedEmail({
    to: profile?.email,
    fullName: profile?.full_name ?? "Volunteer",
    hours: Number(entry.hours),
    activityDate: entry.activity_date,
    reason: entry.rejection_reason,
  })
}

export async function rejectVolunteerHours(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await verifySession()
  const parsed = rejectVolunteerHoursSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return fieldErrors(parsed.error)

  const admin = createAdminClient()
  const { data: row, error } = await admin
    .from("volunteer_hours")
    .select("id, user_id, chapter_id")
    .eq("id", parsed.data.hourId)
    .maybeSingle()
  if (error) return failed("load for rejection", error)
  if (!row) return { message: NO_LONGER_PENDING }
  if (!(await canApproveVolunteerHours(row.chapter_id))) {
    return { message: "You can't review hours for this chapter." }
  }
  if (row.user_id === user.id) {
    return { message: "Someone else has to review your own hours." }
  }

  const { data: rejected, error: rejectError } = await admin
    .from("volunteer_hours")
    .update({
      status: "rejected",
      rejected_by: user.id,
      rejected_at: new Date().toISOString(),
      rejection_reason: parsed.data.reason,
    })
    .eq("id", row.id)
    .eq("status", "pending")
    .select("*")
    .maybeSingle()
  if (rejectError) return failed("reject", rejectError)
  if (!rejected) return { message: NO_LONGER_PENDING }

  await emailRejection(rejected as VolunteerHour)
  revalidateVolunteerPaths()
  return { success: true, message: "Entry rejected." }
}
