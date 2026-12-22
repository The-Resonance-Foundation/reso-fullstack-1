import "server-only"

import { sendReviewerDigestEmail } from "@/lib/email/applicants"
import { isDigestDay } from "@/lib/reminders/days"
import { profilesById, rows, sendInBatches, type Admin } from "@/lib/reminders/shared"
import type { HeldRole } from "@/lib/reminders/eligibility"

type Waiting = { chapter_id: string | null }[]

/** Pending work each reviewer is responsible for, every third day. */
export async function sendReviewerDigests(admin: Admin, today: string) {
  if (!isDigestDay(today)) return { sent: 0, failed: 0 }

  const [applicants, students, hours, reviewers] = await Promise.all([
    rows(admin.from("applicants").select("chapter_id").eq("stage", "applied")),
    rows(admin.from("students").select("chapter_id").eq("status", "pending")),
    rows(admin.from("volunteer_hours").select("chapter_id").eq("status", "pending")),
    rows(
      admin
        .from("user_roles")
        .select("user_id, role, chapter_id")
        .eq("status", "active")
        .in("role", [
          "board_of_director",
          "program_administrator",
          "chapter_president",
          "chapter_officer",
        ])
    ),
  ])

  const byUser = new Map<string, HeldRole[]>()
  for (const reviewer of reviewers) {
    byUser.set(reviewer.user_id, [...(byUser.get(reviewer.user_id) ?? []), reviewer])
  }
  const digests = [...byUser].flatMap(([userId, roles]) => {
    const counts = pendingFor(roles, { applicants, students, hours })
    return counts.applicants + counts.students + counts.hours ? [{ userId, ...counts }] : []
  })

  const profiles = await profilesById(admin, digests.map((d) => d.userId))
  return sendInBatches(digests, async ({ userId, ...counts }) => [
    await sendReviewerDigestEmail({
      to: profiles.get(userId)?.email,
      fullName: profiles.get(userId)?.full_name ?? "there",
      ...counts,
      idempotencyKey: `review-digest/${today}/${userId}`,
    }),
  ])
}

/** One digest per person, at their widest reach. */
function pendingFor(
  roles: HeldRole[],
  pending: { applicants: Waiting; students: Waiting; hours: Waiting }
) {
  const isBoard = roles.some((r) => r.role === "board_of_director")
  const isProgramAdmin = roles.some((r) => r.role === "program_administrator")
  const everywhere = isBoard || isProgramAdmin
  const chapters = roles.map((r) => r.chapter_id)
  const presidentOf = roles
    .filter((r) => r.role === "chapter_president")
    .map((r) => r.chapter_id)

  const inChapters = (list: Waiting, ids: (string | null)[]) =>
    list.filter((row) => row.chapter_id !== null && ids.includes(row.chapter_id)).length
  const reviewable = (list: Waiting) =>
    everywhere ? list.length : inChapters(list, chapters)

  // Hours: the board approves all of them, program administrators only chapter
  // hours, presidents their own chapter's, and other officers none.
  const hours = isBoard
    ? pending.hours.length
    : isProgramAdmin
      ? pending.hours.filter((row) => row.chapter_id !== null).length
      : inChapters(pending.hours, presidentOf)

  return {
    applicants: reviewable(pending.applicants),
    students: reviewable(pending.students),
    hours,
    scopeLabel: everywhere ? "across the organization" : "in your chapter",
  }
}
