"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"
import { invalidForm, type ActionState } from "@/lib/actions/state"
import { canAssignRole, canManageChapters, canRemoveRole } from "@/lib/auth/permissions"
import { grantRole, revokeRole } from "@/lib/auth/role-changes"
import { isChapterRole } from "@/lib/auth/role-rules"
import { verifySession } from "@/lib/auth/session"
import { getPortalMembers } from "@/lib/data/members"
import { sendRoleGrantedEmail } from "@/lib/email/account"
import { createAdminClient } from "@/lib/supabase/admin"
import { getServerClientOrThrow } from "@/lib/supabase/server"
import type { UserRole } from "@/types/database"
import { APP_ROLES, CHAPTER_STATUSES } from "@/types/enums"
import { ROLE_LABELS } from "@/types/roles"
import { routes } from "@/lib/routes"

const chapterSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Enter the chapter's name.")
    .max(100, "Keep the name under 100 characters."),
  slug: z
    .string()
    .trim()
    .min(2, "Enter a short name for web addresses, like rock-hill.")
    .max(60, "Keep this under 60 characters.")
    .regex(/^[a-z0-9-]+$/, "Use only lowercase letters, numbers and hyphens."),
  city: z.string().trim().max(100, "Keep the city under 100 characters."),
  state: z.string().trim().toUpperCase().max(2, "Use the two-letter state code, like TX."),
  status: z.enum(CHAPTER_STATUSES, "Choose active or inactive."),
})

const assignRoleSchema = z.object({
  userId: z.uuid("Select a member."),
  role: z.enum(APP_ROLES, "Select a role."),
  chapterId: z.uuid("Select a chapter.").nullable(),
})

export async function upsertChapter(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  await verifySession()
  if (!(await canManageChapters())) {
    return { message: "Only the board can change chapters." }
  }

  const validated = chapterSchema.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug"),
    city: formData.get("city") ?? "",
    state: formData.get("state") ?? "",
    status: formData.get("status"),
  })
  if (!validated.success) return invalidForm(validated.error)

  const chapterId = String(formData.get("chapterId") ?? "")
  const chapter = {
    ...validated.data,
    city: validated.data.city || null,
    state: validated.data.state || null,
  }

  const chapters = (await getServerClientOrThrow()).from("chapters")
  const { data: saved, error } = chapterId
    ? await chapters.update(chapter).eq("id", chapterId).select("id")
    : await chapters.insert(chapter).select("id")

  if (error?.code === "23505") {
    return { errors: { slug: ["Another chapter already uses this. Pick a different one."] } }
  }
  if (error || !saved.length) {
    console.error("upsertChapter", error?.message ?? "no row saved")
    return { message: "We couldn't save the chapter. Please try again." }
  }

  revalidatePath(routes.portal.dashboard, "layout")
  revalidatePath(routes.chapters)
  return { success: true, message: chapterId ? "Chapter updated." : "Chapter created." }
}

export async function assignUserRole(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await verifySession()

  const validated = assignRoleSchema.safeParse({
    userId: formData.get("userId"),
    role: formData.get("role"),
    chapterId: formData.get("chapterId") || null,
  })
  if (!validated.success) return invalidForm(validated.error)

  const { userId, role, chapterId } = validated.data
  if (isChapterRole(role) && !chapterId) {
    return { errors: { chapterId: ["Select a chapter for this role."] } }
  }
  if (!isChapterRole(role) && chapterId) {
    return { message: `${ROLE_LABELS[role]} is an organization-wide role, so it can't have a chapter.` }
  }
  if (!(await canAssignRole(role, chapterId))) {
    return { message: "You can't give out this role." }
  }

  const member = (await getPortalMembers()).find((person) => person.userId === userId)
  if (!member) return { errors: { userId: ["Select a member from the list."] } }

  const chapter = chapterId && (await findActiveChapter(chapterId))
  if (chapterId && !chapter) {
    return { errors: { chapterId: ["That chapter isn't active. Select another one."] } }
  }

  const granted = await grantRole({ userId, role, chapterId, actorId: user.id })
  if (granted === "already_held") {
    return { message: `${member.fullName} already has this role.` }
  }
  if (granted === "failed") {
    return { message: "We couldn't assign the role. Please try again." }
  }

  await sendRoleGrantedEmail({
    to: member.email,
    fullName: member.fullName,
    roleLabel: ROLE_LABELS[role],
    chapterName: chapter ? chapter.name : null,
  })

  revalidatePath(routes.portal.dashboard, "layout")
  return { success: true, message: `${member.fullName} now has the ${ROLE_LABELS[role]} role.` }
}

async function findActiveChapter(id: string): Promise<{ name: string } | null> {
  const { data } = await createAdminClient()
    .from("chapters")
    .select("name")
    .match({ id, status: "active" })
    .maybeSingle()
  return data
}

export async function removeUserRole(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await verifySession()

  const { data } = await createAdminClient()
    .from("user_roles")
    .select("user_id, role, chapter_id")
    .eq("id", String(formData.get("userRoleId") ?? ""))
    .maybeSingle()
  const held = data as Pick<UserRole, "user_id" | "role" | "chapter_id"> | null

  if (!held || !(await canRemoveRole(held.role, held.chapter_id))) {
    return { message: "We couldn't find that role, or it isn't yours to remove." }
  }
  // Only the board can remove board roles, so this also keeps the last member on.
  if (held.role === "board_of_director" && held.user_id === user.id) {
    return { message: "You can't remove your own board role. Ask another board member." }
  }

  const removed = await revokeRole({
    userId: held.user_id,
    role: held.role,
    chapterId: held.chapter_id,
    actorId: user.id,
  })
  if (!removed) return { message: "We couldn't remove the role. Please try again." }

  revalidatePath(routes.portal.dashboard, "layout")
  return {
    success: true,
    message:
      held.role === "tutor"
        ? "Tutor role removed. Their students need a new tutor, and upcoming lessons were cancelled."
        : `${ROLE_LABELS[held.role]} role removed.`,
  }
}
