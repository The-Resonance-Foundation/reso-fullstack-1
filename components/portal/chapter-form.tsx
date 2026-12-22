"use client"

import { useState } from "react"
import { Pencil, Plus } from "lucide-react"
import { upsertChapter } from "@/app/actions/admin"
import { SubmitButton } from "@/components/forms/submit-button"
import { FormDialog } from "@/components/forms/form-dialog"
import { Button } from "@/components/ui/button"
import { DialogFooter } from "@/components/ui/dialog"
import { FormFieldError } from "@/components/forms/form-field-error"
import { useFormAction } from "@/components/forms/use-form-action"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { Chapter } from "@/types/database"
import { CHAPTER_STATUSES } from "@/types/enums"

function ChapterForm({
  chapter,
  onSuccess,
}: {
  chapter?: Chapter
  onSuccess: () => void
}) {
  const { state, pending, onSubmit } = useFormAction(upsertChapter, { onSuccess })

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {chapter ? <input type="hidden" name="chapterId" value={chapter.id} /> : null}

      <div className="space-y-2">
        <Label htmlFor="name">Name</Label>
        <Input id="name" name="name" defaultValue={chapter?.name} required />
        <FormFieldError errors={state?.errors?.name} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="slug">Web address name</Label>
        <Input
          id="slug"
          name="slug"
          defaultValue={chapter?.slug}
          required
          autoCapitalize="none"
          aria-describedby="slug-hint"
        />
        <p id="slug-hint" className="text-xs text-muted-foreground">
          The short name used in links, like north-dallas. Small letters, numbers, and hyphens.
        </p>
        <FormFieldError errors={state?.errors?.slug} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="city">City</Label>
          <Input id="city" name="city" defaultValue={chapter?.city ?? ""} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="state">State</Label>
          <Input id="state" name="state" defaultValue={chapter?.state ?? ""} maxLength={2} />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="status">Status</Label>
        <Select name="status" defaultValue={chapter?.status ?? "active"} required>
          <SelectTrigger id="status">
            <SelectValue placeholder="Select status" />
          </SelectTrigger>
          <SelectContent>
            {CHAPTER_STATUSES.map((status) => (
              <SelectItem key={status} value={status}>
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <DialogFooter>
        <SubmitButton pending={pending} pendingLabel="Saving...">
          {chapter ? "Update chapter" : "Create chapter"}
        </SubmitButton>
      </DialogFooter>
    </form>
  )
}

export function NewChapterDialog({ trigger }: { trigger?: React.ReactNode }) {
  const [open, setOpen] = useState(false)

  return (
    <FormDialog
      open={open}
      onOpenChange={setOpen}
      trigger={
        trigger ?? (
          <Button>
            <Plus className="h-4 w-4" aria-hidden />
            New chapter
          </Button>
        )
      }
      title="New chapter"
      description="Families can enroll in it and people can hold roles in it right away. "
    >
      <ChapterForm onSuccess={() => setOpen(false)} />
    </FormDialog>
  )
}

export function EditChapterDialog({ chapter }: { chapter: Chapter }) {
  const [open, setOpen] = useState(false)

  return (
    <FormDialog
      open={open}
      onOpenChange={setOpen}
      trigger={
        <Button variant="outline" size="sm">
          <Pencil className="h-3.5 w-3.5" aria-hidden />
          Edit
        </Button>
      }
      title={
        <>
          Edit {chapter.name}
        </>
      }
      description="Change its details, or make it inactive."
    >
      <ChapterForm chapter={chapter} onSuccess={() => setOpen(false)} />
    </FormDialog>
  )
}
