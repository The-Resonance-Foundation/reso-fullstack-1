import "server-only"

import { button, html } from "@/lib/email/html"
import { emailLayout, siteLink } from "@/lib/email/layout"
import { deliver, sendToMany } from "@/lib/email/send"

/** Immediate email for a new portal message. */
export async function emailMessageNotification({
  recipients,
  senderName,
  preview,
  conversationId,
}: {
  recipients: { email: string | null; name: string | null }[]
  senderName: string
  preview: string
  conversationId: string
}) {
  const link = siteLink(`/dashboard/messages/${conversationId}`)
  await Promise.all(
    recipients.map(({ email, name }) =>
      deliver(
        email,
        `New message from ${senderName}`,
        emailLayout({
          greeting: `Hi ${name ?? "there"}`,
          body: html`<p><strong>${senderName}</strong> sent you a message in the Resonance portal:</p>
<blockquote style="margin:12px 0;padding:8px 12px;border-left:3px solid #1c2447">${preview.slice(0, 160)}</blockquote>
${button(link, "Read and reply")}`,
        })
      )
    )
  )
}

/** Immediate email for a published announcement. */
export async function emailAnnouncementNotification({
  emails,
  title,
  body,
  scopeName,
}: {
  emails: (string | null)[]
  title: string
  body: string
  scopeName: string
}) {
  await sendToMany(
    emails,
    `${scopeName} announcement: ${title}`,
    emailLayout({
      body: html`<p><strong>${title}</strong></p>
<p style="white-space:pre-line">${body}</p>
${button(siteLink("/dashboard/announcements"), "View announcements")}`,
    })
  )
}
