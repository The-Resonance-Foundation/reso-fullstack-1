"use client"

import { updateEventStatus } from "@/app/actions/events"
import { ConfirmActionButton } from "@/components/forms/confirm-action-button"
import { AttendeesTable } from "@/components/portal/events/attendees-table"
import { EditEventDialog } from "@/components/portal/events/edit-event-dialog"
import { Button } from "@/components/ui/button"
import type { EventWithMeta } from "@/lib/data/events"
import { canChangeEventStatus, canEditEvent } from "@/lib/events/rules"
import { hasPassed } from "@/lib/format/date"

/** Buttons and the guest list for the people who run the event. */
export function EventManagerTools({ event }: { event: EventWithMeta }) {
  return (
    <div className="space-y-4 border-t border-border pt-4">
      <h2 className="text-base font-semibold">Manage this event</h2>
      <div className="flex flex-wrap gap-2">
        {canEditEvent(event) ? <EditEventDialog event={event} /> : null}
        {canChangeEventStatus(event.status, "published") && !hasPassed(event.ends_at) ? (
          <ConfirmActionButton
            trigger={<Button size="sm">Publish event</Button>}
            title="Publish this event?"
            description="Members will see it on the events page and can RSVP."
            confirmLabel="Publish"
            destructive={false}
            action={updateEventStatus}
            fields={{ eventId: event.id, status: "published" }}
          />
        ) : null}
        {canChangeEventStatus(event.status, "completed") && hasPassed(event.starts_at) ? (
          <ConfirmActionButton
            trigger={
              <Button size="sm" variant="outline">
                Mark completed
              </Button>
            }
            title="Mark this event completed?"
            description="Use this once the event is over. You can't undo it."
            confirmLabel="Mark completed"
            destructive={false}
            action={updateEventStatus}
            fields={{ eventId: event.id, status: "completed" }}
          />
        ) : null}
        {canChangeEventStatus(event.status, "cancelled") ? (
          <ConfirmActionButton
            trigger={
              <Button size="sm" variant="destructiveOutline">
                Cancel event
              </Button>
            }
            title="Cancel this event?"
            description="It will be marked cancelled and RSVPs will close. Everyone who said going or maybe gets a message. You can't undo this."
            confirmLabel="Cancel event"
            action={updateEventStatus}
            fields={{ eventId: event.id, status: "cancelled" }}
          />
        ) : null}
      </div>

      <AttendeesTable event={event} />
    </div>
  )
}
