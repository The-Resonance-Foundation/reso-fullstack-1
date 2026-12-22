"use client"

import { useState } from "react"
import { CalendarPlus } from "lucide-react"
import { requestLesson } from "@/app/actions/lesson-requests"
import { FormDialog } from "@/components/forms/form-dialog"
import { FormFieldError } from "@/components/forms/form-field-error"
import { NativeSelect } from "@/components/forms/native-select"
import { useDialogForm } from "@/components/forms/use-dialog-form"
import { Button } from "@/components/ui/button"
import { DateField } from "@/components/ui/date-picker"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { celebrate } from "@/lib/celebrate"
import { dateKey, formatClock } from "@/lib/format/date"
import type { ParentRequestContext } from "@/lib/data/lesson-requests"
import { DAYS_OF_WEEK } from "@/types/enums"

export function RequestLessonDialog({ context }: { context: ParentRequestContext }) {
  const [studentId, setStudentId] = useState(context.students[0]?.id ?? "")
  const student = context.students.find((s) => s.id === studentId)
  const [tutorId, setTutorId] = useState(student?.tutors[0]?.id ?? "")
  const tutor =
    student?.tutors.find((t) => t.id === tutorId) ?? student?.tutors[0] ?? null
  const [slotId, setSlotId] = useState("")
  const selectedSlot = tutor?.availability.find((s) => s.id === slotId) ?? null

  const { dialog, state, pending, onSubmit } = useDialogForm(requestLesson, {
    onSuccess: () => celebrate(),
  })

  const slots = tutor?.availability ?? []

  return (
    <FormDialog
      {...dialog}
      trigger={
        <Button size="sm">
          <CalendarPlus aria-hidden />
          Request a lesson
        </Button>
      }
      title="Request a lesson"
      description="Pick one of your tutor&rsquo;s weekly times and a date. The lesson is on your calendar once the tutor says yes."
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="studentId">Student</Label>
          <NativeSelect
            id="studentId"
            name="studentId"
            required
            value={studentId}
            onChange={(e) => {
              setStudentId(e.target.value)
              const next = context.students.find((s) => s.id === e.target.value)
              setTutorId(next?.tutors[0]?.id ?? "")
              setSlotId("")
            }}
          >
            {context.students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.first_name} {s.last_name}
              </option>
            ))}
          </NativeSelect>
          <FormFieldError errors={state?.errors?.studentId} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="tutorUserId">Tutor</Label>
          <NativeSelect
            id="tutorUserId"
            name="tutorUserId"
            required
            value={tutor?.id ?? ""}
            onChange={(e) => {
              setTutorId(e.target.value)
              setSlotId("")
            }}
          >
            {(student?.tutors ?? []).map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </NativeSelect>
          <FormFieldError errors={state?.errors?.tutorUserId} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="availabilityId">Weekly time</Label>
          {slots.length ? (
            <NativeSelect
              id="availabilityId"
              name="availabilityId"
              required
              value={slotId}
              onChange={(e) => setSlotId(e.target.value)}
            >
              <option value="" disabled>
                Choose a time
              </option>
              {slots.map((slot) => (
                <option key={slot.id} value={slot.id}>
                  {DAYS_OF_WEEK[slot.day_of_week]}s, {formatClock(slot.start_time)} to{" "}
                  {formatClock(slot.end_time)}
                </option>
              ))}
            </NativeSelect>
          ) : (
            <p className="text-sm text-muted-foreground">
              This tutor hasn&rsquo;t added any times yet. Message them to find one.
            </p>
          )}
          <FormFieldError errors={state?.errors?.availabilityId} />
        </div>

        {selectedSlot ? (
          <div className="space-y-2">
            <Label htmlFor="date">Date</Label>
            <DateField
              key={slotId}
              id="date"
              name="date"
              required
              minDate={dateKey()}
              allowedWeekdays={[selectedSlot.day_of_week]}
              placeholder={`Pick a ${DAYS_OF_WEEK[selectedSlot.day_of_week]}`}
            />
            <FormFieldError errors={state?.errors?.date} />
          </div>
        ) : null}

        <div className="space-y-2">
          <Label htmlFor="note">Note (optional)</Label>
          <Textarea id="note" name="note" rows={2} maxLength={1000} />
          <FormFieldError errors={state?.errors?.note} />
        </div>

        <Button type="submit" disabled={pending || !selectedSlot} className="w-full sm:w-auto">
          {pending ? "Sending..." : "Send request"}
        </Button>
      </form>
    </FormDialog>
  )
}
