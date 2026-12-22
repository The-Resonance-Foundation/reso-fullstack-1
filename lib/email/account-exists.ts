import "server-only"

import { button, html } from "@/lib/email/html"
import { emailLayout, siteLink } from "@/lib/email/layout"
import { sendEmail } from "@/lib/email/send"
import { routes } from "@/lib/routes"

/** Someone tried to sign up with an address that already has an account. */
export async function sendAccountExistsEmail({
  to,
  fullName,
}: {
  to: string
  fullName: string
}) {
  return sendEmail({
    to,
    subject: "You already have a Resonance Foundation account",
    html: emailLayout({
      greeting: `Hi ${fullName}`,
      body: html`<p>Someone, probably you, just tried to create an account with this email. You already have one, so there is nothing new to set up.</p>
${button(siteLink(routes.auth.login), "Log in")}
<p>Forgot your password? <a href="${siteLink(routes.auth.forgotPassword)}">Choose a new one</a>.</p>
<p>If this was not you, you can ignore this email. Nothing about your account has changed.</p>`,
      signOff: "With appreciation",
    }),
    mirrorToPersonal: false,
  })
}
