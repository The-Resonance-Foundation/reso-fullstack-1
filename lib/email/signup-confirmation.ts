import "server-only"

import { button, html } from "@/lib/email/html"
import { emailLayout } from "@/lib/email/layout"
import { sendEmail } from "@/lib/email/send"

/** Leaves the name out: anyone can sign up with any name and any address. */
export async function sendSignupConfirmationEmail({
  to,
  confirmLink,
}: {
  to: string
  confirmLink: string
}) {
  return sendEmail({
    to,
    subject: "Confirm your Resonance Foundation account",
    html: emailLayout({
      greeting: "Hello",
      body: html`<p>Thanks for signing up with The Resonance Foundation. Confirm your email to open the member portal:</p>
${button(confirmLink, "Confirm my email")}
<p>If you did not create this account, you can ignore this email.</p>`,
      signOff: "With appreciation",
    }),
    // Sign-in link: account address only.
    mirrorToPersonal: false,
  })
}
