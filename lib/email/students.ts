import "server-only"

import { button, html } from "@/lib/email/html"
import { emailLayout, siteLink } from "@/lib/email/layout"
import { deliver, sendEmail } from "@/lib/email/send"

/** Student enrollment and tutor matching. */

/** Student registration approved: the family can start requesting lessons. */
export async function sendStudentApprovalEmail({
  to,
  studentName,
  chapterName,
}: {
  to: string
  studentName: string
  chapterName?: string | null
}) {
  return deliver(
    to,
    `${studentName} is approved and lessons can begin`,
    emailLayout({
      greeting: "Hello",
      body: html`<p><strong>${studentName}</strong> has been approved and is ready to start. Every lesson is completely free.</p>
${chapterName && html`<p>Chapter: <strong>${chapterName}</strong></p>`}
<p>Sign in and open the Lessons page to request a time when your tutor is available.</p>
${button(siteLink("/dashboard/lessons"), "Request a lesson")}`,
      signOff: "Happy playing",
    })
  )
}

export async function sendStudentRejectionEmail({
  to,
  studentName,
  chapterName,
}: {
  to: string
  studentName: string
  chapterName?: string | null
}) {
  return sendEmail({
    to,
    subject: "Update on your Resonance Foundation enrollment",
    html: emailLayout({
      greeting: "Hello",
      body: html`<p>Thank you for enrolling <strong>${studentName}</strong> with The Resonance Foundation.</p>
${chapterName && html`<p>Chapter: <strong>${chapterName}</strong></p>`}
<p>After review, we are unable to approve this enrollment at this time. If you have questions or would like to discuss next steps, please reply to this email or contact your chapter.</p>`,
      signOff: "With appreciation",
    }),
  })
}

/** A tutor stopped teaching a student: tell whoever has an address here. */
export async function sendTutoringEndedEmails({
  tutorEmail,
  tutorName,
  parentEmail,
  studentName,
}: {
  tutorEmail?: string | null
  tutorName: string
  parentEmail?: string | null
  studentName: string
}) {
  await Promise.all([
    deliver(
      tutorEmail,
      `You are no longer assigned to ${studentName}`,
      emailLayout({
        greeting: `Hi ${tutorName}`,
        body: html`<p>Your chapter leaders ended your tutoring of <strong>${studentName}</strong>, so their page and lesson tools are no longer in your portal.</p>
<p>If this is a surprise, message your chapter leaders in the portal.</p>
${button(siteLink("/dashboard/messages"), "Open Messages")}`,
        signOff: "With appreciation",
      })
    ),
    deliver(
      parentEmail,
      `${tutorName} is no longer ${studentName}'s tutor`,
      emailLayout({
        greeting: "Hello",
        body: html`<p><strong>${tutorName}</strong> is no longer the tutor for <strong>${studentName}</strong>.</p>
<p>We will email you when there is a new match. If you have a question, message your chapter leaders in the portal.</p>
${button(siteLink("/dashboard/messages"), "Open Messages")}`,
        signOff: "With appreciation",
      })
    ),
  ])
}

/** A tutor and student were matched: tell both sides. */
export async function sendTutorAssignmentEmails({
  tutorEmail,
  tutorName,
  parentEmail,
  studentName,
  chapterName,
}: {
  tutorEmail: string | null | undefined
  tutorName: string
  parentEmail: string | null | undefined
  studentName: string
  chapterName?: string | null
}) {
  const where = chapterName ? ` (${chapterName} chapter)` : ""
  await Promise.all([
    deliver(
      tutorEmail,
      `New student assigned: ${studentName}`,
      emailLayout({
        greeting: `Hi ${tutorName}`,
        body: html`<p>You have been assigned a new student: <strong>${studentName}</strong>${where}.</p>
<p>Open My Students to see their instrument and level, and make sure your availability is up to date so the family can request a first lesson. A message thread with the family has been opened for you.</p>
${button(siteLink("/dashboard/tutor/students"), "Open My Students")}`,
        signOff: "Happy teaching",
      })
    ),
    deliver(
      parentEmail,
      `${studentName} has been matched with a tutor`,
      emailLayout({
        greeting: "Hello",
        body: html`<p><strong>${studentName}</strong> has been matched with their tutor, <strong>${tutorName}</strong>${where}.</p>
<p>You can now request a lesson at one of the tutor's weekly times, and message them in the portal.</p>
${button(siteLink("/dashboard/lessons"), "Request a lesson")}`,
        signOff: "Happy playing",
      })
    ),
  ])
}
