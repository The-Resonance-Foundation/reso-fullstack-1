"use client"

import { Pencil } from "lucide-react"
import { updateEvent } from "@/app/actions/events"
import { FormDialog } from "@/components/forms/form-dialog"
import { SubmitButton } from "@/components/forms/submit-button"
import { useDialogForm } from "@/components/forms/use-dialog-form"
import { EventFields } from "@/components/portal/events/event-fields"
import { Button } from "@/components/ui/button"
import type { Event } from "@/types/database"

export function EditEventDialog({ event }: { event: Event }) {
  const { dialog, state, pending, onSubmit } = useDialogForm(updateEvent)

  return (
    <FormDialog
      {...dialog}
      trigger={
        <Button size="sm" variant="outline">
          <Pencil aria-hidden />
          Edit
        </Button>
      }
      title="Edit event"
      description={
        event.status === "published"
          ? "If the time or place changes, everyone who said going or maybe gets a message. Times are Central time."
          : "Times are Central time."
      }
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <input type="hidden" name="eventId" value={event.id} />
        <EventFields state={state} event={event} />
        <SubmitButton pending={pending} pendingLabel="Saving...">
          Save changes
        </SubmitButton>
      </form>
    </FormDialog>
  )
}
