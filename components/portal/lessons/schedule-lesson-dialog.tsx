"use client"

import { useRef } from "react"
import { CalendarPlus } from "lucide-react"
import { scheduleLesson } from "@/app/actions/lessons"
import { SubmitButton } from "@/components/forms/submit-button"
import { FormDialog } from "@/components/forms/form-dialog"
import { FormFieldError } from "@/components/forms/form-field-error"
import { useDialogForm } from "@/components/forms/use-dialog-form"
import { Button } from "@/components/ui/button"
import { DialogFooter } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { hourAfter } from "@/lib/format/date"
import type { Student } from "@/types/database"

/** With one student in the list, there is nothing to choose. */
export function ScheduleLessonDialog({
  students,
  trigger,
}: {
  students: Student[]
  trigger?: React.ReactNode
}) {
  const endInput = useRef<HTMLInputElement>(null)
  const single = students.length === 1 ? students[0] : null
  const { dialog, state, pending, onSubmit } = useDialogForm(scheduleLesson)

  function suggestEnd(event: React.ChangeEvent<HTMLInputElement>) {
    if (endInput.current) endInput.current.value = hourAfter(event.target.value)
  }

  return (
    <FormDialog
      {...dialog}
      trigger={
        trigger ?? (
          <Button disabled={!students.length}>
            <CalendarPlus className="h-4 w-4" aria-hidden />
            Schedule lesson
          </Button>
        )
      }
      title="Schedule a lesson"
      description={
        <>
          {students.length === 0
            ? "You need an assigned student before you can schedule a lesson."
            : single
              ? `Set the date and time for ${single.first_name} ${single.last_name}.`
              : "Pick a student, then set the date and time."}{" "}
          Times are Central time.
        </>
      }
    >
      {students.length ? (
        <form onSubmit={onSubmit} className="space-y-4">
          {single ? (
            <input type="hidden" name="studentId" value={single.id} />
          ) : (
            <div className="space-y-2">
              <Label htmlFor="studentId">Student</Label>
              <Select name="studentId" required>
                <SelectTrigger id="studentId">
                  <SelectValue placeholder="Select student" />
                </SelectTrigger>
                <SelectContent>
                  {students.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.first_name} {s.last_name}
                      {s.instrument ? ` · ${s.instrument}` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormFieldError errors={state?.errors?.studentId} />
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="scheduledStart">Start</Label>
              <Input
                id="scheduledStart"
                name="scheduledStart"
                type="datetime-local"
                onChange={suggestEnd}
                required
              />
              <FormFieldError errors={state?.errors?.scheduledStart} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="scheduledEnd">End</Label>
              <Input
                ref={endInput}
                id="scheduledEnd"
                name="scheduledEnd"
                type="datetime-local"
                required
              />
              <FormFieldError errors={state?.errors?.scheduledEnd} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="location">Location (optional)</Label>
            <Input id="location" name="location" />
            <FormFieldError errors={state?.errors?.location} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="meetingLink">Meeting link (optional)</Label>
            <Input id="meetingLink" name="meetingLink" type="url" placeholder="https://..." />
            <FormFieldError errors={state?.errors?.meetingLink} />
          </div>
          <DialogFooter>
            <SubmitButton pending={pending} pendingLabel="Scheduling...">
              Schedule lesson
            </SubmitButton>
          </DialogFooter>
        </form>
      ) : null}
    </FormDialog>
  )
}
