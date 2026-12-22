import "server-only"

import { button, html } from "@/lib/email/html"
import { emailLayout } from "@/lib/email/layout"
import { sendEmail } from "@/lib/email/send"

export async function sendPasswordResetEmail({
  to,
  fullName,
  resetLink,
}: {
  to: string
  fullName: string
  resetLink: string
}) {
  return sendEmail({
    to,
    subject: "Reset your Resonance Foundation password",
    html: emailLayout({
      greeting: `Hi ${fullName}`,
      body: html`<p>We received a request to reset your password for The Resonance Foundation member portal.</p>
${button(resetLink, "Reset my password")}
<p>This link expires after a short time. If you did not request a reset, you can ignore this email.</p>`,
      signOff: "With appreciation",
    }),
    // Credential link: account address only.
    mirrorToPersonal: false,
  })
}
