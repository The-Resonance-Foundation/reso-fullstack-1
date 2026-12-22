import "server-only"

import { button, html } from "@/lib/email/html"
import { emailLayout, siteLink } from "@/lib/email/layout"
import { deliver } from "@/lib/email/send"

/** A role was granted directly from the Roles page. */
export async function sendRoleGrantedEmail({
  to,
  fullName,
  roleLabel,
  chapterName,
}: {
  to: string | null | undefined
  fullName: string
  roleLabel: string
  chapterName?: string | null
}) {
  const where = chapterName ? ` for the ${chapterName} chapter` : ""
  await deliver(
    to,
    `You are now a ${roleLabel} at The Resonance Foundation`,
    emailLayout({
      greeting: `Hi ${fullName}`,
      body: html`<p>You have been given the <strong>${roleLabel}</strong> role${where}.</p>
<p>The tools that come with it are in your portal menu now.</p>
${button(siteLink("/login"), "Open the portal")}`,
      signOff: "Welcome",
    })
  )
}
