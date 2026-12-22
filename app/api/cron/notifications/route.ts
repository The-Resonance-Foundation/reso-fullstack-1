import { createHash, timingSafeEqual } from "node:crypto"
import { NextResponse } from "next/server"
import { dateKey } from "@/lib/format/date"
import { sendEventReminders } from "@/lib/reminders/events"
import { sendLessonReminders } from "@/lib/reminders/lessons"
import { sendPracticeNudges } from "@/lib/reminders/practice"
import { sendReviewerDigests } from "@/lib/reminders/reviewers"
import type { Tally } from "@/lib/reminders/shared"
import { createAdminClient } from "@/lib/supabase/admin"

export const dynamic = "force-dynamic"
export const maxDuration = 60

/** Run once each morning by Vercel Cron (see vercel.json). */
export async function GET(request: Request) {
  if (!hasCronSecret(request)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 })
  }

  const admin = createAdminClient()
  const now = new Date()
  const today = dateKey(now)
  const sections: Record<string, () => Promise<Tally>> = {
    eventReminders: () => sendEventReminders(admin, today),
    lessonReminders: () => sendLessonReminders(admin, today, now),
    reviewerDigests: () => sendReviewerDigests(admin, today),
    practiceNudges: () => sendPracticeNudges(admin, today),
  }

  const sent: Record<string, number> = {}
  const failed: string[] = []
  for (const [name, run] of Object.entries(sections)) {
    try {
      const tally = await run()
      sent[name] = tally.sent
      if (tally.failed) failed.push(name)
    } catch (error) {
      console.error(`cron ${name}`, error)
      failed.push(name)
    }
  }

  return NextResponse.json(
    { ok: !failed.length, sent, failed },
    { status: failed.length ? 500 : 200 }
  )
}

function hasCronSecret(request: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret) return false
  // Hashing first gives equal lengths, which the constant-time compare needs.
  const hash = (value: string) => createHash("sha256").update(value).digest()
  return timingSafeEqual(
    hash(request.headers.get("authorization") ?? ""),
    hash(`Bearer ${secret}`)
  )
}
