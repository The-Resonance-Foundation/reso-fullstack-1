"use client"

import { UserPlus } from "lucide-react"
import { addStudent } from "@/app/actions/students"
import { SubmitButton } from "@/components/forms/submit-button"
import { FormDialog } from "@/components/forms/form-dialog"
import { FormFieldError } from "@/components/forms/form-field-error"
import { useDialogForm } from "@/components/forms/use-dialog-form"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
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
import { celebrate } from "@/lib/celebrate"
import type { Chapter } from "@/types/database"
import { SKILL_LEVELS } from "@/types/enums"

export function AddStudentDialog({
  chapters,
  trigger,
}: {
  chapters: Chapter[]
  trigger?: React.ReactNode
}) {

  const { dialog, state, pending, onSubmit } = useDialogForm(addStudent, {
    onSuccess: () => celebrate(),
  })

  return (
    <FormDialog
      {...dialog}
      trigger={
        trigger ?? (
          <Button>
            <UserPlus className="h-4 w-4" aria-hidden />
            Add student
          </Button>
        )
      }
      title="Add a student"
      description="Your chapter reviews each new student before lessons begin. "
    >
      {chapters.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No chapter is linked to your parent account yet.
        </p>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="studentName">Student&apos;s first and last name</Label>
            <Input id="studentName" name="studentName" required />
            <FormFieldError errors={state?.errors?.studentName} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="chapterId">Chapter</Label>
            <Select
              name="chapterId"
              required
              defaultValue={chapters.length === 1 ? chapters[0].id : undefined}
            >
              <SelectTrigger id="chapterId">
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

          <div className="space-y-2">
            <Label htmlFor="instrument">Instrument</Label>
            <Input id="instrument" name="instrument" required />
            <FormFieldError errors={state?.errors?.instrument} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="skillLevel">Skill level (optional)</Label>
            <Select name="skillLevel">
              <SelectTrigger id="skillLevel">
                <SelectValue placeholder="Select skill level" />
              </SelectTrigger>
              <SelectContent>
                {SKILL_LEVELS.map((level) => (
                  <SelectItem key={level} value={level}>
                    {level.charAt(0).toUpperCase() + level.slice(1)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label className="flex items-start gap-2 text-sm">
              <Checkbox name="consentsAccepted" required className="mt-0.5" />
              <span>
                I agree to the required photo release, liability waiver, and
                code of conduct on behalf of this student.
              </span>
            </label>
            <FormFieldError errors={state?.errors?.consentsAccepted} />
          </div>

          <DialogFooter>
            <SubmitButton pending={pending} pendingLabel="Adding...">
              Add student
            </SubmitButton>
          </DialogFooter>
        </form>
      )}
    </FormDialog>
  )
}
