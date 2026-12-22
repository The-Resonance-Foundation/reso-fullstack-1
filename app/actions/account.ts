"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { z } from "zod"
import type { ActionState } from "@/lib/actions/state"
import {
  cancelPersonalEmailRequest,
  confirmPersonalEmail,
  requestPersonalEmail,
} from "@/lib/auth/personal-email"
import { getProfile, getUserRoles, verifySession } from "@/lib/auth/session"
import { getAuthBaseUrl } from "@/lib/config/url"
import { sendRoleGrantedEmail } from "@/lib/email/account"
import { sendPersonalEmailAddedNotice, sendPersonalEmailRequest } from "@/lib/email/personal-email"
import { createAdminClient } from "@/lib/supabase/admin"
import { ROLE_LABELS } from "@/types/roles"
import { routes } from "@/lib/routes"

const TRY_AGAIN = "Something went wrong on our side. Please try again in a few minutes."

const noteSchema = z.object({
  note: z
    .string()
    .trim()
    .max(500, "Keep the note under 500 characters.")
    .optional(),
})

/**
 * Guests leave a short note that appears under their name in the admin
 * members list, so the board knows which role to assign when onboarding
 * someone who did not go through an application (an existing officer, say).
 */
export async function updateOnboardingNote(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await verifySession()

  const validated = noteSchema.safeParse({
    note: formData.get("note") || undefined,
  })
  if (!validated.success) {
    return { errors: validated.error.flatten().fieldErrors }
  }

  const admin = createAdminClient()
  const { error } = await admin
    .from("profiles")
    .update({ onboarding_note: validated.data.note || null })
    .eq("id", user.id)

  if (error) {
    console.error("onboarding note", error.message)
    return { message: TRY_AGAIN }
  }

  revalidatePath(routes.portal.dashboard)
  revalidatePath(routes.portal.admin.roles)

  return {
    success: true,
    message: validated.data.note
      ? "Note saved. Administrators will see it next to your name."
      : "Note cleared.",
  }
}

const notificationEmailSchema = z.object({
  notificationEmail: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email({ error: "Enter a valid email address." })),
})

/**
 * A personal address that receives a copy of every portal email alongside
 * the account address. Members sign in with an address they may rarely
 * check; this makes sure notifications reach one they actually read. It takes
 * effect once someone at that address confirms it.
 */
export async function updateNotificationEmail(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await verifySession()

  const validated = notificationEmailSchema.safeParse({
    notificationEmail: formData.get("notificationEmail"),
  })
  if (!validated.success) {
    return { errors: validated.error.flatten().fieldErrors }
  }

  const { notificationEmail } = validated.data
  const profile = await getProfile()
  if (notificationEmail === user.email?.toLowerCase()) {
    return { message: "That is already your account email. Please add a different address." }
  }
  if (notificationEmail === profile?.notification_email) {
    return { success: true, message: `Portal emails already go to ${notificationEmail}.` }
  }

  const request = await requestPersonalEmail(user.id, notificationEmail)
  if (!request) {
    return { message: "You have changed this address a lot today. Please try again tomorrow." }
  }

  const query = new URLSearchParams({ user: user.id, token: request.token })
  const result = await sendPersonalEmailRequest({
    to: notificationEmail,
    accountEmail: user.email!,
    idempotencyKey: request.sendKey,
    confirmLink: `${getAuthBaseUrl()}/auth/personal-email?${query}`,
  })
  if (!result.sent) {
    console.error("personal email request not sent", result.reason)
    return { message: "We could not send a message to that address. Please try again later." }
  }

  return {
    success: true,
    message: `Almost done. Open the email we sent to ${notificationEmail} to confirm it.`,
  }
}

const confirmPersonalEmailSchema = z.object({ user: z.uuid(), token: z.string().min(1) })

/** The button on /auth/personal-email. The token proves who owns the address, so no sign-in. */
export async function confirmNotificationEmail(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const link = confirmPersonalEmailSchema.safeParse(Object.fromEntries(formData))
  const confirmed = link.success
    ? await confirmPersonalEmail(link.data.user, link.data.token)
    : null
  if (!confirmed) {
    return {
      message: "That link has expired or was already used. Add the address again from the portal.",
    }
  }

  if (confirmed.accountEmail) {
    const result = await sendPersonalEmailAddedNotice({
      to: confirmed.accountEmail,
      personalEmail: confirmed.personalEmail,
    })
    if (!result.sent) console.error("personal email notice not sent", result.reason)
  }

  revalidatePath(routes.portal.dashboard)
  revalidatePath(routes.portal.admin.roles)

  return {
    success: true,
    message: `Done. Portal emails will also go to ${confirmed.personalEmail}.`,
  }
}

/** Stop copying portal emails to the personal address. */
export async function clearNotificationEmail(): Promise<ActionState> {
  const user = await verifySession()

  await cancelPersonalEmailRequest(user.id)
  const { error } = await createAdminClient()
    .from("profiles")
    .update({ notification_email: null })
    .eq("id", user.id)

  if (error) {
    console.error("clear personal email", error.message)
    return { message: TRY_AGAIN }
  }

  revalidatePath(routes.portal.dashboard)
  revalidatePath(routes.portal.admin.roles)

  return { success: true, message: "Removed. Emails go to your account address only." }
}

const transferSchema = z.object({
  chapterId: z.uuid({ error: "Please select a chapter." }),
})

/**
 * A guest converts their account into a parent (family) account for a chosen
 * chapter. Mirrors the /join family signup path, which self-assigns the
 * student_parent role at account creation — this is the same trust level,
 * just for people who created a plain account first. Guests only: anyone
 * holding a role already must go through an administrator.
 */
export async function transferToParentAccount(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await verifySession()

  const validated = transferSchema.safeParse({
    chapterId: formData.get("chapterId"),
  })
  if (!validated.success) {
    return { errors: validated.error.flatten().fieldErrors }
  }

  const roles = await getUserRoles()
  if (roles.length > 0) {
    return {
      message:
        "Your account already has a role. Ask an administrator to add the parent role instead.",
    }
  }

  const admin = createAdminClient()

  const { data: chapter } = await admin
    .from("chapters")
    .select("id, name")
    .eq("id", validated.data.chapterId)
    .eq("status", "active")
    .maybeSingle()

  if (!chapter) {
    return { message: "That chapter is not available." }
  }

  const { error } = await admin.from("user_roles").insert({
    user_id: user.id,
    chapter_id: chapter.id,
    role: "student_parent",
    status: "active",
  })

  if (error && error.code !== "23505") {
    console.error("transfer to parent account", error.message)
    return { message: TRY_AGAIN }
  }

  await admin.from("audit_logs").insert({
    actor_user_id: user.id,
    action: "role_changed",
    entity_type: "user_role",
    entity_id: user.id,
    chapter_id: chapter.id,
    summary: "Guest transferred to a parent account",
    metadata: {
      user_id: user.id,
      role: "student_parent",
      chapter_id: chapter.id,
      change: "assigned",
    },
  })

  const profile = await getProfile()
  await sendRoleGrantedEmail({
    to: user.email,
    fullName: profile?.full_name ?? "there",
    roleLabel: ROLE_LABELS.student_parent,
    chapterName: chapter.name,
  })

  revalidatePath(routes.portal.dashboard)
  redirect(routes.portal.students)
}
