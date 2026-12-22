import "server-only"

import { button, html } from "@/lib/email/html"
import { emailLayout, siteLink } from "@/lib/email/layout"
import { deliver } from "@/lib/email/send"
import { formatDateTime, formatTimeRange } from "@/lib/format/date"
import { routes } from "@/lib/routes"
import type { Event } from "@/types/database"

/** Sent the day before an event to everyone who RSVP'd going or maybe. */
export async function sendEventReminderEmail({
  to,
  title,
  startsAt,
  location,
  idempotencyKey,
}: {
  to: string | null | undefined
  title: string
  startsAt: string
  location?: string | null
  idempotencyKey?: string
}) {
  return deliver(
    to,
    `Reminder: ${title} is tomorrow`,
    emailLayout({
      greeting: "Hello",
      body: html`<p>A friendly reminder that <strong>${title}</strong> is tomorrow.</p>
<p>When: <strong>${formatDateTime(startsAt)}</strong></p>
${location && html`<p>Where: <strong>${location}</strong></p>`}
<p>If your plans changed, please update your RSVP so organizers can plan.</p>
${button(siteLink("/dashboard/events"), "View the event")}`,
      signOff: "See you there",
    }),
    idempotencyKey
  )
}

type EventNotice = {
  to: string | null | undefined
  event: Pick<Event, "id" | "title" | "starts_at" | "ends_at" | "location">
}

export async function sendEventCancelledEmail({ to, event }: EventNotice) {
  return deliver(
    to,
    `Cancelled: ${event.title}`,
    emailLayout({
      greeting: "Hello",
      body: html`<p><strong>${event.title}</strong> on <strong>${formatDateTime(event.starts_at)}</strong> has been cancelled. You don't need to do anything.</p>
${button(siteLink(routes.portal.events), "See other events")}`,
    })
  )
}

/** The time or place of an event changed. */
export async function sendEventChangedEmail({ to, event }: EventNotice) {
  return deliver(
    to,
    `Changed: ${event.title}`,
    emailLayout({
      greeting: "Hello",
      body: html`<p>The time or place of <strong>${event.title}</strong> has changed. Here are the new details.</p>
<p>When: <strong>${formatTimeRange(event.starts_at, event.ends_at)}</strong></p>
${event.location && html`<p>Where: <strong>${event.location}</strong></p>`}
<p>If you can't make it anymore, please update your RSVP.</p>
${button(siteLink(routes.portal.event(event.id)), "View the event")}`,
    })
  )
}
