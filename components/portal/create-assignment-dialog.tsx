"use client"

import { ClipboardPlus } from "lucide-react"
import { createAssignment } from "@/app/actions/assignments"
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
import { Textarea } from "@/components/ui/textarea"
import { dateKey } from "@/lib/format/date"
import type { Student } from "@/types/database"

/** With one student in the list, there is nothing to choose. */
export function CreateAssignmentDialog({
  students,
  trigger,
}: {
  students: Student[]
  trigger?: React.ReactNode
}) {
  const single = students.length === 1 ? students[0] : null

  const { dialog, state, pending, onSubmit } = useDialogForm(createAssignment)

  return (
    <FormDialog
      {...dialog}
      trigger={
        trigger ?? (
          <Button disabled={!students.length}>
            <ClipboardPlus className="h-4 w-4" aria-hidden />
            New assignment
          </Button>
        )
      }
      title="New assignment"
      description={
        <>
          {single
            ? `Homework for ${single.first_name} ${single.last_name}. The family sees it right away.`
            : "Assign homework to one of your students. The family sees it right away."}
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4">
        {single ? (
          <input type="hidden" name="studentId" value={single.id} />
        ) : (
          <div className="space-y-2">
            <Label htmlFor="assignment-student">Student</Label>
            <Select name="studentId" required>
              <SelectTrigger id="assignment-student">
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
        <div className="space-y-2">
          <Label htmlFor="assignment-title">Title</Label>
          <Input id="assignment-title" name="title" required />
          <FormFieldError errors={state?.errors?.title} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="assignment-description">Description (optional)</Label>
          <Textarea id="assignment-description" name="description" rows={3} />
          <FormFieldError errors={state?.errors?.description} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="assignment-due">Due date (optional)</Label>
          <Input id="assignment-due" name="dueDate" type="date" min={dateKey()} />
          <FormFieldError errors={state?.errors?.dueDate} />
        </div>
        <DialogFooter>
          <SubmitButton pending={pending} pendingLabel="Creating...">
            Create assignment
          </SubmitButton>
        </DialogFooter>
      </form>
    </FormDialog>
  )
}
