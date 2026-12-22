"use server"

import { after } from "next/server"
import { invalidForm, type ActionState } from "@/lib/actions/state"
import { runsChapter } from "@/lib/auth/permissions"
import { getActiveRoleNames, verifySession } from "@/lib/auth/session"
import { fetchAll } from "@/lib/data/fetch-all"
import { getProfilesById } from "@/lib/data/profiles"
import { emailAnnouncementNotification } from "@/lib/email/messages"
import { messagePreview } from "@/lib/messaging/text"
import { revalidateAnnouncementPaths } from "@/lib/portal/revalidate"
import { routes } from "@/lib/routes"
import { createAdminClient } from "@/lib/supabase/admin"
import { announcementEditSchema, announcementSchema } from "@/lib/validations/messages"
import { isBoard } from "@/types/enums"

const NOTIFICATIONS_PER_INSERT = 500
const EMAILS_PER_BATCH = 100

/** The board writes to everyone; whoever runs a chapter writes to that chapter. */
async function mayAnnounceTo(chapterId: string | null) {
  return chapterId ? runsChapter(chapterId) : isBoard(await getActiveRoleNames())
}

/** Active members of a chapter, or of the whole organization. */
async function getAudience(chapterId: string | null) {
  let query = createAdminClient()
    .from("user_roles")
    .select("user_id")
    .eq("status", "active")
    .order("id")
  if (chapterId) query = query.eq("chapter_id", chapterId)
  const rows = await fetchAll<{ user_id: string }>("getAudience", query)
  return [...new Set(rows.map((row) => row.user_id))]
}

type Announcement = { title: string; body: string }

async function notifyAudience(userIds: string[], { title, body }: Announcement) {
  const admin = createAdminClient()
  for (let i = 0; i < userIds.length; i += NOTIFICATIONS_PER_INSERT) {
    const { error } = await admin.from("notifications").insert(
      userIds.slice(i, i + NOTIFICATIONS_PER_INSERT).map((userId) => ({
        user_id: userId,
        notification_type: "announcement",
        title,
        body: messagePreview(body, 200),
        link_path: routes.portal.announcements,
      }))
    )
    if (error) console.error("notifyAudience", error.message)
  }
}

async function emailAudience(
  userIds: string[],
  announcement: Announcement & { scopeName: string }
) {
  const profiles = [...(await getProfilesById(userIds)).values()]
  for (let i = 0; i < profiles.length; i += EMAILS_PER_BATCH) {
    await emailAnnouncementNotification({
      ...announcement,
      emails: profiles.slice(i, i + EMAILS_PER_BATCH).map((profile) => profile.email),
    })
  }
}

export async function publishAnnouncement(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const input = announcementSchema.safeParse({
    chapterId: formData.get("chapterId") || undefined,
    title: formData.get("title"),
    body: formData.get("body"),
  })
  if (!input.success) return invalidForm(input.error)
  const { chapterId = null, title, body } = input.data

  const user = await verifySession()
  if (!(await mayAnnounceTo(chapterId))) {
    return {
      message: chapterId
        ? "You can only send announcements to chapters you run."
        : "Only the board can send an announcement to everyone. Choose a chapter instead.",
    }
  }

  const admin = createAdminClient()
  const { data, error } = await admin
    .from("announcements")
    .insert({ chapter_id: chapterId, title, body, created_by: user.id })
    .select("chapters(name)")
    .single<{ chapters: { name: string } | null }>()
  if (error) {
    console.error("publishAnnouncement", error.message)
    return { message: "The announcement wasn't published. Please try again." }
  }

  const audience = await getAudience(chapterId)
  await notifyAudience(audience, { title, body })
  const scopeName = data.chapters ? `${data.chapters.name} chapter` : "Resonance Foundation"
  after(() => emailAudience(audience, { title, body, scopeName }))

  revalidateAnnouncementPaths()
  return { success: true, message: "Announcement published." }
}

const NOT_EDITABLE = "We couldn't find that announcement, or it isn't yours to change."

/** Whether the signed-in member may change this announcement. */
async function mayChange(id: string) {
  const { data } = await createAdminClient()
    .from("announcements")
    .select("chapter_id")
    .eq("id", id)
    .maybeSingle<{ chapter_id: string | null }>()
  return Boolean(data && (await mayAnnounceTo(data.chapter_id)))
}

/** Fixes the wording. Nobody is notified again. */
export async function updateAnnouncement(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  await verifySession()
  const input = announcementEditSchema.safeParse(Object.fromEntries(formData))
  if (!input.success) return invalidForm(input.error)
  const { id, title, body } = input.data
  if (!(await mayChange(id))) return { message: NOT_EDITABLE }

  const { error } = await createAdminClient()
    .from("announcements")
    .update({ title, body })
    .eq("id", id)
  if (error) {
    console.error("updateAnnouncement", error.message)
    return { message: "Your changes weren't saved. Please try again." }
  }

  revalidateAnnouncementPaths()
  return { success: true, message: "Announcement updated." }
}

export async function deleteAnnouncement(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  await verifySession()
  const id = String(formData.get("id") ?? "")
  if (!(await mayChange(id))) return { message: NOT_EDITABLE }

  const { error } = await createAdminClient().from("announcements").delete().eq("id", id)
  if (error) {
    console.error("deleteAnnouncement", error.message)
    return { message: "The announcement wasn't deleted. Please try again." }
  }

  revalidateAnnouncementPaths()
  return { success: true, message: "Announcement deleted." }
}
