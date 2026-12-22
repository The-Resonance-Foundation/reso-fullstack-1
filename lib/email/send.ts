import "server-only"

import { SafeHtml } from "@/lib/email/html"
import { expandRecipients, isDeliverable } from "@/lib/email/recipients"

export type SendResult = { sent: true } | { sent: false; reason: string }

const BCC_CHUNK = 40

const sender = () =>
  process.env.RESEND_FROM_EMAIL ?? "The Resonance Foundation <onboarding@resend.dev>"

async function post(
  message: Record<string, unknown>,
  idempotencyKey?: string,
  retries = 2
): Promise<SendResult> {
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) return { sent: false, reason: "Email is not set up on this server" }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        ...(idempotencyKey && { "Idempotency-Key": idempotencyKey }),
      },
      body: JSON.stringify({ from: sender(), ...message }),
    })
    if (response.ok) return { sent: true }
    // Resend limits requests per second, which a batch of reminders can hit.
    if (response.status === 429 && retries > 0) {
      await new Promise((resolve) => setTimeout(resolve, 1000))
      return post(message, idempotencyKey, retries - 1)
    }
    return { sent: false, reason: await response.text() }
  } catch (error) {
    return { sent: false, reason: String(error) }
  }
}

/** Sends one email. Never throws; the result says whether it went out. */
export async function sendEmail({
  to,
  subject,
  html,
  replyTo,
  mirrorToPersonal = true,
  idempotencyKey,
}: {
  to: string
  subject: string
  html: SafeHtml
  replyTo?: string
  /**
   * Notifications also go to the member's personal address. Set false for
   * anything carrying a sign-in link: a second inbox must not be able to take
   * over the account.
   */
  mirrorToPersonal?: boolean
  /** Resend drops a repeat of the same key for a day, so a re-run cannot send twice. */
  idempotencyKey?: string
}): Promise<SendResult> {
  const recipients = mirrorToPersonal
    ? await expandRecipients([to])
    : [to].filter(isDeliverable)
  if (!recipients.length) return { sent: false, reason: "no deliverable recipient" }
  // One message each, so nobody sees another address.
  const results = await Promise.all(
    recipients.map((address) =>
      post(
        {
          to: address,
          subject: oneLine(subject),
          html: html.value,
          reply_to: replyTo && oneLine(replyTo),
        },
        idempotencyKey && `${idempotencyKey}/${address}`
      )
    )
  )
  return results[0]
}

/**
 * For notifications nobody waits on: skips empty and test addresses (null) and
 * logs failures. Subjects are not logged because they can name a child.
 */
export async function deliver(
  to: string | null | undefined,
  subject: string,
  html: SafeHtml,
  idempotencyKey?: string
) {
  if (!isDeliverable(to)) return null
  const result = await sendEmail({ to, subject, html, idempotencyKey })
  if (!result.sent) console.error("email not sent", result.reason)
  return result
}

/** One announcement to many people, who never see each other's address. */
export async function sendToMany(
  emails: (string | null | undefined)[],
  subject: string,
  html: SafeHtml
) {
  const bcc = await expandRecipients(emails)
  const to = sender().match(/<([^>]+)>/)?.[1] ?? sender()
  for (let i = 0; i < bcc.length; i += BCC_CHUNK) {
    const result = await post({
      to,
      bcc: bcc.slice(i, i + BCC_CHUNK),
      subject: oneLine(subject),
      html: html.value,
    })
    if (!result.sent) console.error("announcement not sent", result.reason)
  }
}

/** Keeps line breaks and control characters out of email headers. */
const oneLine = (text: string) => text.replace(/[\s\p{Cc}]+/gu, " ").trim()
