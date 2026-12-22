import "server-only"

import { button, html } from "@/lib/email/html"
import { emailLayout, siteLink } from "@/lib/email/layout"
import { deliver } from "@/lib/email/send"

/** Weekly gentle nudge to families whose students have not logged practice. */
export async function sendPracticeNudgeEmail({
  to,
  studentNames,
  idempotencyKey,
}: {
  to: string | null | undefined
  studentNames: string[]
  idempotencyKey?: string
}) {
  const names = new Intl.ListFormat("en-US").format(studentNames)
  const have = studentNames.length === 1 ? "has" : "have"
  return deliver(
    to,
    "A little practice goes a long way",
    emailLayout({
      greeting: "Hello",
      body: html`<p>Just a friendly note: <strong>${names}</strong> ${have} not logged any practice in the past 7 days. Even ten minutes counts, and tutors use the log to shape the next lesson.</p>
<p>No pressure, and no judgment. Music should stay fun.</p>
${button(siteLink("/dashboard/practice"), "Log practice")}`,
      signOff: "Keep playing",
    }),
    idempotencyKey
  )
}

/** Congratulations when a student hits a practice streak milestone. */
export async function sendPracticeMilestoneEmail({
  to,
  studentName,
  streak,
}: {
  to: string | null | undefined
  studentName: string
  streak: number
}) {
  await deliver(
    to,
    `${studentName} just hit a ${streak} day practice streak!`,
    emailLayout({
      greeting: "Hello",
      body: html`<p>Something worth celebrating: <strong>${studentName}</strong> has now practiced <strong>${streak} days in a row</strong>.</p>
<p>Consistency is the whole secret to learning an instrument, and this is what it looks like. Tell them we are proud of them.</p>
${button(siteLink("/dashboard/practice"), "See the streak")}`,
      signOff: "Keep it going",
    })
  )
}
