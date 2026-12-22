import "server-only"

import { button, html } from "@/lib/email/html"
import { emailLayout, siteLink } from "@/lib/email/layout"
import { deliver } from "@/lib/email/send"
import { formatDateOnly } from "@/lib/format/date"
import { countHours } from "@/lib/volunteer/totals"

/** Volunteer hours approved and the certificate is ready to download. */
export async function sendHoursApprovedEmail({
  to,
  fullName,
  totalHours,
}: {
  to: string | null | undefined
  fullName: string
  totalHours: number
}) {
  await deliver(
    to,
    "Your volunteer hours were approved and your certificate is ready",
    emailLayout({
      greeting: `Hi ${fullName}`,
      body: html`<p>Your <strong>${countHours(totalHours)}</strong> of volunteering were approved, and your official Certificate of Volunteer Service is ready.</p>
<p>You can preview or download it any time from the Certificates page.</p>
${button(siteLink("/dashboard/volunteer/certificates"), "View your certificate")}`,
      signOff: "Thank you for your service",
    })
  )
}

/** Volunteer hours rejected, with the reviewer's reason. */
export async function sendHoursRejectedEmail({
  to,
  fullName,
  hours,
  activityDate,
  reason,
}: {
  to: string | null | undefined
  fullName: string
  hours: number
  activityDate: string
  reason?: string | null
}) {
  await deliver(
    to,
    "Update on your logged volunteer hours",
    emailLayout({
      greeting: `Hi ${fullName}`,
      body: html`<p>Your volunteer hours entry (<strong>${countHours(hours)} on ${formatDateOnly(activityDate)}</strong>) was not approved.</p>
${reason && html`<p>Reviewer's note: <em>${reason}</em></p>`}
<p>You are welcome to correct the details and log the entry again from the portal.</p>
${button(siteLink("/dashboard/volunteer/hours"), "Log hours")}`,
      signOff: "With appreciation",
    })
  )
}
