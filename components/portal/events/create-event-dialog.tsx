"use client"

import { useState } from "react"
import { Plus } from "lucide-react"
import { createEvent } from "@/app/actions/events"
import { FormDialog } from "@/components/forms/form-dialog"
import { FormFieldError } from "@/components/forms/form-field-error"
import { NativeSelect } from "@/components/forms/native-select"
import { useFormAction } from "@/components/forms/use-form-action"
import { EventFields } from "@/components/portal/events/event-fields"
import { Button } from "@/components/ui/button"
import { DialogFooter } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { celebrate } from "@/lib/celebrate"
import type { Chapter } from "@/types/database"

type EventFormProps = {
  chapters: Chapter[]
  canInviteEveryone: boolean
  onSuccess: () => void
}

function EventForm({ chapters, canInviteEveryone, onSuccess }: EventFormProps) {
  const { state, pending, onSubmit } = useFormAction(createEvent, {
    onSuccess: () => {
      celebrate()
      onSuccess()
    },
  })

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="event-chapter">Who it is for</Label>
        <NativeSelect id="event-chapter" name="chapterId">
          {canInviteEveryone ? <option value="">Everyone in the organization</option> : null}
          {chapters.map((chapter) => (
            <option key={chapter.id} value={chapter.id}>
              {chapter.name}
            </option>
          ))}
        </NativeSelect>
        <FormFieldError errors={state?.errors?.chapterId} />
      </div>
      <EventFields state={state} />
      <DialogFooter>
        <Button type="submit" name="status" value="draft" variant="outline" disabled={pending}>
          Save as draft
        </Button>
        <Button type="submit" name="status" value="published" disabled={pending}>
          {pending ? <Spinner size="sm" /> : null}
          Publish now
        </Button>
      </DialogFooter>
    </form>
  )
}

export function CreateEventDialog({
  chapters,
  canInviteEveryone,
}: Omit<EventFormProps, "onSuccess">) {
  const [open, setOpen] = useState(false)

  return (
    <FormDialog
      open={open}
      onOpenChange={setOpen}
      trigger={
        <Button>
          <Plus className="h-4 w-4" aria-hidden />
          Create event
        </Button>
      }
      title="Create event"
      description="Members only see it once it is published. Times are Central time."
    >
      <EventForm
        chapters={chapters}
        canInviteEveryone={canInviteEveryone}
        onSuccess={() => setOpen(false)}
      />
    </FormDialog>
  )
}
