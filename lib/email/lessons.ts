import "server-only"

import { button, html } from "@/lib/email/html"
import { emailLayout, siteLink } from "@/lib/email/layout"
import { deliver } from "@/lib/email/send"
import { formatDateTime, formatTime } from "@/lib/format/date"

/** Sent the morning of a scheduled lesson to the tutor and the family. */
export async function sendLessonReminderEmails({
  tutorEmail,
  tutorName,
  parentEmail,
  studentName,
  scheduledStart,
  location,
  idempotencyKey,
}: {
  tutorEmail: string | null | undefined
  tutorName: string
  parentEmail: string | null | undefined
  studentName: string
  scheduledStart: string
  location?: string | null
  idempotencyKey?: string
}) {
  const message = (greeting: string, lead: ReturnType<typeof html>, signOff: string) =>
    emailLayout({
      greeting,
      body: html`<p>${lead}</p>
<p>When: <strong>${formatDateTime(scheduledStart)}</strong></p>
${location && html`<p>Where: <strong>${location}</strong></p>`}
${button(siteLink("/dashboard/lessons"), "Open lessons")}`,
      signOff,
    })

  return Promise.all([
    deliver(
      tutorEmail,
      `Lesson today: ${studentName} at ${formatTime(scheduledStart)}`,
      message(
        `Hi ${tutorName}`,
        html`You have a lesson with <strong>${studentName}</strong> today.`,
        "Happy teaching"
      ),
      idempotencyKey && `${idempotencyKey}/tutor`
    ),
    deliver(
      parentEmail,
      `Lesson today for ${studentName}`,
      message(
        "Hello",
        html`<strong>${studentName}</strong> has a lesson today with ${tutorName}.`,
        "Happy playing"
      ),
      idempotencyKey && `${idempotencyKey}/family`
    ),
  ])
}

/** A scheduled lesson was cancelled: tell both sides. */
export async function sendLessonCancelledEmails({
  tutorEmail,
  tutorName,
  parentEmail,
  studentName,
  scheduledStart,
}: {
  tutorEmail: string | null | undefined
  tutorName: string
  parentEmail: string | null | undefined
  studentName: string
  scheduledStart: string
}) {
  const when = formatDateTime(scheduledStart)
  const message = (greeting: string) =>
    emailLayout({
      greeting,
      body: html`<p>The lesson for <strong>${studentName}</strong> on <strong>${when}</strong> has been <strong>cancelled</strong>.</p>
<p>You can request or schedule a new time in the portal, or send a message to arrange one.</p>
${button(siteLink("/dashboard/lessons"), "Open lessons")}`,
    })

  await Promise.all([
    deliver(tutorEmail, `Lesson cancelled: ${studentName}, ${when}`, message(`Hi ${tutorName}`)),
    deliver(parentEmail, `Lesson cancelled for ${studentName}`, message("Hello")),
  ])
}
