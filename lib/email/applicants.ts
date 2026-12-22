import "server-only"

import { button, html } from "@/lib/email/html"
import { emailLayout, siteLink } from "@/lib/email/layout"
import { deliver, sendEmail } from "@/lib/email/send"
import type { ApplicantType } from "@/types/enums"

/** Applications and reviews: what applicants hear, and what reviewers hear. */

/** Applicant accepted: their role is live the next time they sign in. */
export async function sendApplicantAcceptanceEmail({
  to,
  fullName,
  applicantType,
  positionLabel,
  chapterName,
}: {
  to: string
  fullName: string
  applicantType: ApplicantType
  /** Specific position (e.g. "Chapter President") when finer than the type. */
  positionLabel?: string | null
  chapterName?: string | null
}) {
  const where = chapterName ? ` with the ${chapterName} chapter` : ""
  const what = (positionLabel ?? applicantType).toLowerCase()
  await deliver(
    to,
    "Welcome aboard. Your Resonance Foundation application was accepted",
    emailLayout({
      greeting: `Hi ${fullName}`,
      body: html`<p>Great news: your ${what} application${where} has been <strong>accepted</strong>.</p>
<p>Your new role is already active. Sign in to the portal to get started. Your tools are waiting in the menu.</p>
${button(siteLink("/login"), "Open the portal")}`,
      signOff: "Welcome to the team",
    })
  )
}

export async function sendApplicantRejectionEmail({
  to,
  fullName,
  applicantType,
  chapterName,
}: {
  to: string
  fullName: string
  applicantType: ApplicantType
  chapterName?: string | null
}) {
  return sendEmail({
    to,
    subject: "Update on your Resonance Foundation application",
    html: emailLayout({
      greeting: `Hi ${fullName}`,
      body: html`<p>Thank you for your interest in The Resonance Foundation and for submitting your ${applicantType} application.</p>
${chapterName && html`<p>Chapter: <strong>${chapterName}</strong></p>`}
<p>After review, we are unable to move forward with your application at this time. We encourage you to apply again in a future semester or reach out if you have questions.</p>`,
      signOff: "With appreciation",
    }),
  })
}

/** A new staff application arrived: alert the reviewers with authority. */
export async function sendNewApplicationAlertEmails({
  reviewerEmails,
  applicantName,
  applicantType,
  positionLabel,
  chapterName,
}: {
  reviewerEmails: (string | null)[]
  applicantName: string
  applicantType: ApplicantType
  /** Specific position (e.g. "Chapter President") when finer than the type. */
  positionLabel?: string | null
  chapterName?: string | null
}) {
  const where = chapterName ? ` for the ${chapterName} chapter` : ""
  const what = (positionLabel ?? applicantType).toLowerCase()
  const message = emailLayout({
    greeting: "Hello",
    body: html`<p><strong>${applicantName}</strong> just applied as a ${what}${where} and is waiting for review.</p>
${button(siteLink("/dashboard/applicants"), "Review the application")}`,
  })
  await Promise.all(
    [...new Set(reviewerEmails)].map((to) =>
      deliver(to, `New ${what} application to review`, message)
    )
  )
}

/** Every-three-days summary of pending review work, per reviewer. */
export async function sendReviewerDigestEmail({
  to,
  fullName,
  applicants,
  students,
  hours,
  scopeLabel,
  idempotencyKey,
}: {
  to: string | null | undefined
  fullName: string
  applicants: number
  students: number
  hours: number
  scopeLabel: string
  idempotencyKey?: string
}) {
  const row = (count: number, one: string, many: string) =>
    count > 0 && html`<li><strong>${count}</strong> ${count === 1 ? one : many}</li>`
  const rows = html`${row(applicants, "application awaiting review", "applications awaiting review")}${row(students, "student registration awaiting approval", "student registrations awaiting approval")}${row(hours, "volunteer hour entry awaiting approval", "volunteer hour entries awaiting approval")}`

  return deliver(
    to,
    "Pending work in the Resonance portal",
    emailLayout({
      greeting: `Hi ${fullName}`,
      body: html`<p>A quick summary of what is waiting on a reviewer ${scopeLabel}:</p>
<ul>${rows}</ul>
<p>People are usually waiting on the other side of these, so a few minutes here goes a long way.</p>
${button(siteLink("/dashboard"), "Open the portal")}`,
      signOff: "Thank you",
    }),
    idempotencyKey
  )
}
