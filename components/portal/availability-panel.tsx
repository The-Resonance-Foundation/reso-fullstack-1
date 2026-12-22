"use client"

import { CalendarPlus, Clock, X } from "lucide-react"
import { addAvailability, deleteAvailability } from "@/app/actions/availability"
import { SubmitButton } from "@/components/forms/submit-button"
import { FormDialog } from "@/components/forms/form-dialog"
import { ConfirmActionButton } from "@/components/forms/confirm-action-button"
import { FormFieldError } from "@/components/forms/form-field-error"
import { useDialogForm } from "@/components/forms/use-dialog-form"
import { Button } from "@/components/ui/button"
import { DialogFooter } from "@/components/ui/dialog"
import { EmptyState } from "@/components/ui/empty-state"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { formatClock } from "@/lib/format/date"
import type { TutorAvailability } from "@/types/database"
import { DAYS_OF_WEEK } from "@/types/enums"

type ChapterOption = { id: string; name: string }

export function AddAvailabilityDialog({
  chapters,
  trigger,
}: {
  chapters: ChapterOption[]
  trigger?: React.ReactNode
}) {

  const { dialog, state, pending, onSubmit } = useDialogForm(addAvailability)

  return (
    <FormDialog
      {...dialog}
      trigger={
        trigger ?? (
          <Button disabled={!chapters.length}>
            <CalendarPlus className="h-4 w-4" aria-hidden />
            Add a time
          </Button>
        )
      }
      title="Add availability"
      description="Officers and families can see the times you are free each week. "
    >
      <form onSubmit={onSubmit} className="space-y-4">
        {chapters.length === 1 ? (
          <input type="hidden" name="chapterId" value={chapters[0].id} />
        ) : (
          <div className="space-y-2">
            <Label htmlFor="availability-chapter">Chapter</Label>
            <Select name="chapterId" required>
              <SelectTrigger id="availability-chapter">
                <SelectValue placeholder="Select chapter" />
              </SelectTrigger>
              <SelectContent>
                {chapters.map((chapter) => (
                  <SelectItem key={chapter.id} value={chapter.id}>
                    {chapter.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FormFieldError errors={state?.errors?.chapterId} />
          </div>
        )}
        <div className="space-y-2">
          <Label htmlFor="availability-day">Day</Label>
          <Select name="dayOfWeek" required>
            <SelectTrigger id="availability-day">
              <SelectValue placeholder="Select day" />
            </SelectTrigger>
            <SelectContent>
              {DAYS_OF_WEEK.map((day, index) => (
                <SelectItem key={day} value={String(index)}>
                  {day}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FormFieldError errors={state?.errors?.dayOfWeek} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="availability-start">Start</Label>
            <Input id="availability-start" name="startTime" type="time" required />
            <FormFieldError errors={state?.errors?.startTime} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="availability-end">End</Label>
            <Input id="availability-end" name="endTime" type="time" required />
            <FormFieldError errors={state?.errors?.endTime} />
          </div>
        </div>
        <DialogFooter>
          <SubmitButton pending={pending} pendingLabel="Saving...">
            Add a time
          </SubmitButton>
        </DialogFooter>
      </form>
    </FormDialog>
  )
}

function SlotChip({ slot }: { slot: TutorAvailability }) {
  const range = `${formatClock(slot.start_time)} to ${formatClock(slot.end_time)}`

  return (
    <div className="group flex items-start justify-between gap-1 rounded-lg border border-primary/25 bg-primary/5 px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-primary/50">
      <span className="min-w-0">
        <span className="block text-pretty">{range}</span>
        {slot.chapters?.name ? (
          <span className="block break-words font-normal text-muted-foreground">
            {slot.chapters.name}
          </span>
        ) : null}
      </span>
      <ConfirmActionButton
        trigger={
          <button
            type="button"
            aria-label={`Delete ${DAYS_OF_WEEK[slot.day_of_week]} ${range} time`}
            className="shrink-0 rounded-sm p-0.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="h-3.5 w-3.5" aria-hidden />
          </button>
        }
        title="Delete this time?"
        description={`${DAYS_OF_WEEK[slot.day_of_week]} ${range} will no longer be visible to officers and families.`}
        confirmLabel="Delete"
        action={deleteAvailability}
        fields={{ id: slot.id }}
      />
    </div>
  )
}

export function WeeklyAvailabilityGrid({
  slots,
  chapters,
}: {
  slots: TutorAvailability[]
  chapters: ChapterOption[]
}) {
  if (!slots.length) {
    return (
      <EmptyState
        icon={<Clock aria-hidden />}
        title="No availability set yet"
        description="Add the times you can teach each week so officers and families know when you're free."
        action={
          <AddAvailabilityDialog chapters={chapters} trigger={<Button>Add a time</Button>} />
        }
      />
    )
  }

  const byDay = DAYS_OF_WEEK.map((day, index) => ({
    day,
    slots: slots
      .filter((slot) => slot.day_of_week === index)
      .sort((a, b) => a.start_time.localeCompare(b.start_time)),
  }))

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4 xl:grid-cols-7">
      {byDay.map(({ day, slots: daySlots }, index) => (
        <div
          key={day}
          className="animate-fade-up flex min-h-28 flex-col rounded-xl border bg-card p-3"
          style={{ "--stagger-index": index } as React.CSSProperties}
        >
          <p className="mb-2 text-sm font-semibold">
            <span className="xl:hidden">{day}</span>
            <span className="hidden xl:inline">{day.slice(0, 3)}</span>
          </p>
          {daySlots.length ? (
            <div className="flex flex-col gap-1.5">
              {daySlots.map((slot) => (
                <SlotChip key={slot.id} slot={slot} />
              ))}
            </div>
          ) : (
            <p className="my-auto text-center text-xs text-muted-foreground">No times</p>
          )}
        </div>
      ))}
    </div>
  )
}
