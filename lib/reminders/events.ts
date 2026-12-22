import "server-only"

import { sendEventReminderEmail } from "@/lib/email/events"
import { addDays, dayRange } from "@/lib/reminders/days"
import { canStillAttend } from "@/lib/reminders/eligibility"
import {
  activeRolesByUser,
  profilesById,
  rows,
  sendInBatches,
  type Admin,
} from "@/lib/reminders/shared"

/** Tomorrow's events, to everyone who RSVP'd going or maybe. */
export async function sendEventReminders(admin: Admin, today: string) {
  const { from, to } = dayRange(addDays(today, 1))
  const events = await rows(
    admin
      .from("events")
      .select("id, chapter_id, title, starts_at, location")
      .eq("status", "published")
      .gte("starts_at", from)
      .lt("starts_at", to)
  )
  if (!events.length) return { sent: 0, failed: 0 }

  const rsvps = await rows(
    admin
      .from("event_rsvps")
      .select("event_id, user_id")
      .in("event_id", events.map((e) => e.id))
      .in("status", ["going", "maybe"])
  )
  const userIds = rsvps.map((r) => r.user_id)
  const [profiles, roles] = await Promise.all([
    profilesById(admin, userIds),
    activeRolesByUser(admin, userIds),
  ])

  const reminders = events.flatMap((event) =>
    rsvps
      .filter(
        (r) =>
          r.event_id === event.id &&
          canStillAttend(roles.get(r.user_id) ?? [], event.chapter_id)
      )
      .map((r) => ({ event, userId: r.user_id }))
  )
  return sendInBatches(reminders, async ({ event, userId }) => [
    await sendEventReminderEmail({
      to: profiles.get(userId)?.email,
      title: event.title,
      startsAt: event.starts_at,
      location: event.location,
      idempotencyKey: `event-reminder/${event.id}/${userId}`,
    }),
  ])
}
