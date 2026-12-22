"use client"

import { Pencil } from "lucide-react"
import {
  submitVolunteerHours,
  updatePendingVolunteerHours,
} from "@/app/actions/volunteer-hours"
import { SubmitButton } from "@/components/forms/submit-button"
import { FormDialog } from "@/components/forms/form-dialog"
import { FormFieldError } from "@/components/forms/form-field-error"
import { useDialogForm } from "@/components/forms/use-dialog-form"
import { useFormAction } from "@/components/forms/use-form-action"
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
import { celebrate } from "@/lib/celebrate"
import { dateKey } from "@/lib/format/date"
import { HOUR_CATEGORY_LABELS } from "@/lib/volunteer/categories"
import type { VolunteerHour } from "@/types/database"
import { VOLUNTEER_HOUR_CATEGORIES } from "@/types/enums"

type ChapterOption = { id: string; name: string }

export function VolunteerHourForm({ chapters }: { chapters: ChapterOption[] }) {
  const today = dateKey()
  const { state, pending, onSubmit } = useFormAction(submitVolunteerHours, {
    onSuccess: () => celebrate(),
  })

  if (!chapters.length) {
    return (
      <p className="text-sm text-muted-foreground">
        You need an active tutor or volunteer role in a chapter to log hours.
      </p>
    )
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="chapterId">Chapter</Label>
        <Select name="chapterId" defaultValue={chapters[0]?.id} required>
          <SelectTrigger id="chapterId">
            <SelectValue placeholder="Select chapter" />
          </SelectTrigger>
          <SelectContent>
            {chapters.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <FormFieldError errors={state?.errors?.chapterId} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="category">Category</Label>
          <Select name="category" defaultValue="teaching">
            <SelectTrigger id="category">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {VOLUNTEER_HOUR_CATEGORIES.map((c) => (
                <SelectItem key={c} value={c}>
                  {HOUR_CATEGORY_LABELS[c]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FormFieldError errors={state?.errors?.category} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="hours">Hours</Label>
          <Input
            id="hours"
            name="hours"
            type="number"
            step="0.25"
            min="0.25"
            max="24"
            required
          />
          <FormFieldError errors={state?.errors?.hours} />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="activityDate">Activity date</Label>
        <Input
          id="activityDate"
          name="activityDate"
          type="date"
          defaultValue={today}
          max={today}
          required
        />
        <FormFieldError errors={state?.errors?.activityDate} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="description">Description (optional)</Label>
        <Textarea id="description" name="description" rows={2} />
        <FormFieldError errors={state?.errors?.description} />
      </div>
      <SubmitButton pending={pending} pendingLabel="Submitting...">
        Submit hours
      </SubmitButton>
    </form>
  )
}

export function EditHourDialog({ hour }: { hour: VolunteerHour }) {
  const { dialog, state, pending, onSubmit } = useDialogForm(updatePendingVolunteerHours)

  return (
    <FormDialog
      {...dialog}
      trigger={
        <Button size="sm" variant="outline">
          <Pencil className="h-3.5 w-3.5" aria-hidden />
          Edit
        </Button>
      }
      title="Edit hours"
      description="Update this pending entry before it&apos;s reviewed."
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <input type="hidden" name="id" value={hour.id} />
        <input type="hidden" name="chapterId" value={hour.chapter_id ?? "org"} />
        <div className="space-y-2">
          <Label htmlFor={`category-${hour.id}`}>Category</Label>
          <Select name="category" defaultValue={hour.category}>
            <SelectTrigger id={`category-${hour.id}`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {VOLUNTEER_HOUR_CATEGORIES.map((c) => (
                <SelectItem key={c} value={c}>
                  {HOUR_CATEGORY_LABELS[c]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FormFieldError errors={state?.errors?.category} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor={`hours-${hour.id}`}>Hours</Label>
            <Input
              id={`hours-${hour.id}`}
              name="hours"
              type="number"
              step="0.25"
              min="0.25"
              max="24"
              defaultValue={hour.hours}
              required
            />
            <FormFieldError errors={state?.errors?.hours} />
          </div>
          <div className="space-y-2">
            <Label htmlFor={`date-${hour.id}`}>Activity date</Label>
            <Input
              id={`date-${hour.id}`}
              name="activityDate"
              type="date"
              defaultValue={hour.activity_date}
              max={dateKey()}
              required
            />
            <FormFieldError errors={state?.errors?.activityDate} />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor={`description-${hour.id}`}>Description</Label>
          <Textarea
            id={`description-${hour.id}`}
            name="description"
            rows={2}
            defaultValue={hour.description ?? ""}
          />
          <FormFieldError errors={state?.errors?.description} />
        </div>
        <DialogFooter>
          <SubmitButton pending={pending} pendingLabel="Saving...">
            Save changes
          </SubmitButton>
        </DialogFooter>
      </form>
    </FormDialog>
  )
}
