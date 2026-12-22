import { FormFieldError } from "@/components/forms/form-field-error"
import { DateTimeField } from "@/components/ui/date-picker"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import type { ActionState } from "@/lib/actions/state"
import { dateKey, toLocalInputValue } from "@/lib/format/date"
import type { Event } from "@/types/database"

/** What a new event and an edited one have in common. */
export function EventFields({ state, event }: { state: ActionState; event?: Event }) {
  const errors = state?.errors
  const today = dateKey()
  const [startDate, startTime] = event ? toLocalInputValue(event.starts_at).split("T") : []
  const [endDate, endTime] = event ? toLocalInputValue(event.ends_at).split("T") : []

  return (
    <>
      <div className="space-y-2">
        <Label htmlFor="event-title">Title</Label>
        <Input id="event-title" name="title" required minLength={2} defaultValue={event?.title} />
        <FormFieldError errors={errors?.title} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="event-description">Description (optional)</Label>
        <Textarea
          id="event-description"
          name="description"
          rows={3}
          defaultValue={event?.description ?? ""}
        />
        <FormFieldError errors={errors?.description} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="event-location">Location (optional)</Label>
        <Input id="event-location" name="location" defaultValue={event?.location ?? ""} />
        <FormFieldError errors={errors?.location} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="event-starts">Starts</Label>
        <DateTimeField
          id="event-starts"
          name="startsAt"
          required
          minDate={today}
          defaultValue={startDate}
          defaultTime={startTime ?? "17:00"}
        />
        <FormFieldError errors={errors?.startsAt} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="event-ends">Ends</Label>
        <DateTimeField
          id="event-ends"
          name="endsAt"
          required
          minDate={today}
          defaultValue={endDate}
          defaultTime={endTime ?? "19:00"}
        />
        <FormFieldError errors={errors?.endsAt} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="event-capacity">How many people can come (optional)</Label>
        <Input
          id="event-capacity"
          name="capacity"
          type="number"
          min={1}
          defaultValue={event?.capacity ?? ""}
        />
        <FormFieldError errors={errors?.capacity} />
      </div>
    </>
  )
}
