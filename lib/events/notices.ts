import "server-only"

import { sendEventCancelledEmail, sendEventChangedEmail } from "@/lib/email/events"
import { profilesById, sendInBatches } from "@/lib/reminders/shared"
import { routes } from "@/lib/routes"
import { createAdminClient } from "@/lib/supabase/admin"
import type { Event } from "@/types/database"

export type NoticeEvent = Pick<Event, "id" | "title" | "starts_at" | "ends_at" | "location">

const NOTICES = {
  cancelled: { title: "Event cancelled", send: sendEventCancelledEmail },
  changed: { title: "Event details changed", send: sendEventChangedEmail },
}

/**
 * Tells everyone who answered going or maybe, apart from the person who made
 * the change. Run it after responding: a failure here never undoes the change.
 */
export async function tellGuests(
  event: NoticeEvent,
  change: keyof typeof NOTICES,
  actorId: string
) {
  try {
    const admin = createAdminClient()
    const { data: guests } = await admin
      .from("event_rsvps")
      .select("user_id")
      .eq("event_id", event.id)
      .in("status", ["going", "maybe"])
      .neq("user_id", actorId)
      .throwOnError()
    if (!guests.length) return

    const { title, send } = NOTICES[change]
    const { error } = await admin.from("notifications").insert(
      guests.map(({ user_id }) => ({
        user_id,
        notification_type: "event",
        title,
        body: event.title,
        link_path: routes.portal.event(event.id),
      }))
    )
    if (error) console.error("event notifications", error.message)

    const profiles = await profilesById(
      admin,
      guests.map((guest) => guest.user_id)
    )
    await sendInBatches(guests, async ({ user_id }) => [
      await send({ to: profiles.get(user_id)?.email, event }),
    ])
  } catch (error) {
    console.error("event notices", error)
  }
}
