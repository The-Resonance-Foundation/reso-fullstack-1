import "server-only"

import { button, html } from "@/lib/email/html"
import { emailLayout } from "@/lib/email/layout"
import { sendEmail } from "@/lib/email/send"

/**
 * Asks the owner of a personal address whether they want portal emails there.
 * Names the account by its address, because a name could be any text.
 */
export async function sendPersonalEmailRequest({
  to,
  accountEmail,
  confirmLink,
  idempotencyKey,
}: {
  to: string
  accountEmail: string
  confirmLink: string
  idempotencyKey: string
}) {
  return sendEmail({
    to,
    subject: "Confirm this address for Resonance Foundation emails",
    html: emailLayout({
      greeting: "Hello",
      body: html`<p>The account ${accountEmail} asked The Resonance Foundation to send copies of its member portal emails to this address.</p>
${button(confirmLink, "Yes, send them here")}
<p>The link works for one day. If you don't know this person or don't want these emails, ignore this message and nothing will be sent.</p>`,
    }),
    idempotencyKey,
    mirrorToPersonal: false,
  })
}

/** Tells the account's own address that copies now go somewhere else too. */
export async function sendPersonalEmailAddedNotice({
  to,
  personalEmail,
}: {
  to: string
  personalEmail: string
}) {
  return sendEmail({
    to,
    subject: "Your portal emails now also go to another address",
    html: emailLayout({
      greeting: "Hello",
      body: html`<p>Copies of your Resonance Foundation portal emails will now also go to <strong>${personalEmail}</strong>.</p>
<p>If you did not ask for this, log in, choose Remove next to that address on your dashboard, and change your password.</p>`,
      signOff: "With appreciation",
    }),
    mirrorToPersonal: false,
  })
}
