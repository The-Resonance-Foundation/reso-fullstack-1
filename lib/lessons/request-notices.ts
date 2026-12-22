import "server-only"

import { getProfilesById } from "@/lib/data/profiles"
import { button, html, type SafeHtml } from "@/lib/email/html"
import { emailLayout, siteLink } from "@/lib/email/layout"
import { deliver } from "@/lib/email/send"
import { formatDateTime } from "@/lib/format/date"
import { createAdminClient } from "@/lib/supabase/admin"

const LESSONS_PATH = "/dashboard/lessons"

type RequestNotice = { userId: string; studentName: string; start: string }

export function notifyTutorOfRequest({ userId, studentName, start }: RequestNotice) {
  const when = formatDateTime(start)
  return notify(userId, {
    title: "New lesson request",
    detail: `${studentName}, ${when}`,
    subject: "New lesson request in the Resonance portal",
    body: html`<p>A parent asked for a lesson for <strong>${studentName}</strong> on <strong>${when}</strong>.</p>
<p>Approve or decline it in the portal.</p>
${button(siteLink(LESSONS_PATH), "Review the request")}`,
  })
}

export function notifyParentOfDecision({
  userId,
  studentName,
  start,
  approved,
}: RequestNotice & { approved: boolean }) {
  const when = formatDateTime(start)
  return notify(userId, {
    title: approved ? "Lesson request approved" : "Lesson request declined",
    detail: `${studentName}, ${when}`,
    subject: approved ? "Your lesson request was approved" : "Update on your lesson request",
    body: approved
      ? html`<p>Your lesson request for <strong>${studentName}</strong> on <strong>${when}</strong> was approved. It is now on the calendar.</p>
${button(siteLink(LESSONS_PATH), "View your lessons")}`
      : html`<p>The tutor can't make the lesson for <strong>${studentName}</strong> on <strong>${when}</strong>. You can ask for another time, or message the tutor to find one.</p>
${button(siteLink(LESSONS_PATH), "Request another time")}`,
  })
}

/** Portal notification plus an email. A failure here never undoes the request. */
async function notify(
  userId: string,
  notice: { title: string; detail: string; subject: string; body: SafeHtml }
) {
  try {
    const { error } = await createAdminClient().from("notifications").insert({
      user_id: userId,
      notification_type: "assignment",
      title: notice.title,
      body: notice.detail,
      link_path: LESSONS_PATH,
    })
    if (error) console.error("lesson request notification", error.message)

    const profile = (await getProfilesById([userId])).get(userId)
    await deliver(profile?.email, notice.subject, emailLayout({ body: notice.body }))
  } catch (error) {
    console.error("lesson request notice", error)
  }
}
