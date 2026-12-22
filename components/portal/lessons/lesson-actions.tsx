"use client"

import { ClipboardList } from "lucide-react"
import { logLesson, updateLessonStatus } from "@/app/actions/lessons"
import { SubmitButton } from "@/components/forms/submit-button"
import { FormDialog } from "@/components/forms/form-dialog"
import { ConfirmActionButton } from "@/components/forms/confirm-action-button"
import { FormFieldError } from "@/components/forms/form-field-error"
import { useDialogForm } from "@/components/forms/use-dialog-form"
import { Button } from "@/components/ui/button"
import { DialogFooter } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import type { Lesson } from "@/types/database"
import { ATTENDANCE_STATUSES } from "@/types/enums"
import { hasPassed } from "@/lib/format/date"

function LogLessonDialog({ lesson }: { lesson: Lesson }) {
  const { dialog, state, pending, onSubmit } = useDialogForm(logLesson)

  return (
    <FormDialog
      {...dialog}
      trigger={
        <Button size="sm">
          <ClipboardList className="h-3.5 w-3.5" aria-hidden />
          Log lesson
        </Button>
      }
      title="Log this lesson"
      description="This marks the lesson completed and shares your notes with the family. "
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <input type="hidden" name="lessonId" value={lesson.id} />
        <div className="space-y-2">
          <Label htmlFor={`attendance-${lesson.id}`}>Attendance</Label>
          <Select name="attendance" defaultValue="present" required>
            <SelectTrigger id={`attendance-${lesson.id}`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ATTENDANCE_STATUSES.map((status) => (
                <SelectItem key={status} value={status}>
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor={`topics-${lesson.id}`}>Topics covered</Label>
          <Textarea id={`topics-${lesson.id}`} name="topicsCovered" rows={2} />
          <FormFieldError errors={state?.errors?.topicsCovered} />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`notes-${lesson.id}`}>Notes for the family</Label>
          <Textarea id={`notes-${lesson.id}`} name="tutorNotes" rows={2} />
          <FormFieldError errors={state?.errors?.tutorNotes} />
        </div>
        <DialogFooter>
          <SubmitButton pending={pending} pendingLabel="Saving...">
            Save lesson log
          </SubmitButton>
        </DialogFooter>
      </form>
    </FormDialog>
  )
}

/** What a tutor can do with a scheduled lesson. */
export function LessonActions({ lesson }: { lesson: Lesson }) {
  return (
    <div className="mt-auto flex flex-wrap items-center gap-2 border-t pt-3">
      {hasPassed(lesson.scheduled_start) ? (
        <>
          <LogLessonDialog lesson={lesson} />
          <ConfirmActionButton
            trigger={
              <Button size="sm" variant="outline">
                Mark no-show
              </Button>
            }
            title="Mark this lesson as a no-show?"
            description="Use this when the student didn't come. You can't undo it."
            confirmLabel="Mark no-show"
            action={updateLessonStatus}
            fields={{ lessonId: lesson.id, status: "no_show" }}
          />
        </>
      ) : null}
      <ConfirmActionButton
        trigger={
          <Button size="sm" variant="destructiveOutline">
            Cancel lesson
          </Button>
        }
        title="Cancel this lesson?"
        description="The family will see that it is cancelled. You can't undo it."
        confirmLabel="Cancel lesson"
        action={updateLessonStatus}
        fields={{ lessonId: lesson.id, status: "cancelled" }}
      />
    </div>
  )
}
