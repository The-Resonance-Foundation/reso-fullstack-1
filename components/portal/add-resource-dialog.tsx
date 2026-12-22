"use client"

import { useState } from "react"
import { Plus } from "lucide-react"
import { SubmitButton } from "@/components/forms/submit-button"
import { FormDialog } from "@/components/forms/form-dialog"
import { FormFieldError } from "@/components/forms/form-field-error"
import { NativeSelect } from "@/components/forms/native-select"
import { useDialogForm } from "@/components/forms/use-dialog-form"
import { Button } from "@/components/ui/button"
import { DialogFooter } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { UPLOAD_ACCEPT } from "@/lib/resources/files"
import { submitResource } from "@/lib/resources/submit"
import type { Student } from "@/types/database"
import type { ResourceStorageType } from "@/types/enums"

const TYPE_OPTIONS: { value: ResourceStorageType; label: string }[] = [
  { value: "supabase", label: "File from my device" },
  { value: "link", label: "Link to a website" },
  { value: "drive", label: "Google Drive link" },
]

type AddResourceDialogProps = {
  chapters?: { id: string; name: string }[]
  /** Students it can be shared with, on top of a whole chapter. */
  students?: Student[]
  /** Shares with this student only, so there is nobody to choose. */
  onlyFor?: Student
  trigger?: React.ReactNode
}

export function AddResourceDialog({
  chapters = [],
  students = [],
  onlyFor,
  trigger,
}: AddResourceDialogProps) {
  const [chapterId, setChapterId] = useState(chapters[0]?.id ?? "")
  const [type, setType] = useState<ResourceStorageType>("supabase")
  const { dialog, state, pending, onSubmit } = useDialogForm(submitResource)
  const errors = state?.errors
  const chapterStudents = students.filter((student) => student.chapter_id === chapterId)

  return (
    <FormDialog
      {...dialog}
      trigger={
        trigger ?? (
          <Button>
            <Plus className="h-4 w-4" aria-hidden />
            Add resource
          </Button>
        )
      }
      title="Add a resource"
      description={
        <>
          {onlyFor
            ? `Share sheet music or practice material with ${onlyFor.first_name}'s family.`
            : "Share sheet music, links, or files."}
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4">
        {onlyFor ? (
          <>
            <input type="hidden" name="chapterId" value={onlyFor.chapter_id} />
            <input type="hidden" name="studentId" value={onlyFor.id} />
          </>
        ) : (
          <div className="space-y-2">
            <Label htmlFor="resource-chapter">Chapter</Label>
            <NativeSelect
              id="resource-chapter"
              name="chapterId"
              required
              value={chapterId}
              onChange={(event) => setChapterId(event.target.value)}
            >
              {chapters.map((chapter) => (
                <option key={chapter.id} value={chapter.id}>
                  {chapter.name}
                </option>
              ))}
            </NativeSelect>
            <FormFieldError errors={errors?.chapterId} />
          </div>
        )}

        {chapterStudents.length ? (
          <div className="space-y-2">
            <Label htmlFor="resource-student">Who can see it</Label>
            <NativeSelect id="resource-student" name="studentId" key={chapterId}>
              <option value="">Everyone in the chapter</option>
              {chapterStudents.map((student) => (
                <option key={student.id} value={student.id}>
                  Only {student.first_name} {student.last_name}
                </option>
              ))}
            </NativeSelect>
            <FormFieldError errors={errors?.studentId} />
          </div>
        ) : null}

        <div className="space-y-2">
          <Label htmlFor="resource-title">Title</Label>
          <Input id="resource-title" name="title" required minLength={2} />
          <FormFieldError errors={errors?.title} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="resource-description">Description (optional)</Label>
          <Textarea id="resource-description" name="description" rows={2} />
          <FormFieldError errors={errors?.description} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="resource-type">Type</Label>
          <NativeSelect
            id="resource-type"
            name="storageType"
            value={type}
            onChange={(event) => setType(event.target.value as ResourceStorageType)}
          >
            {TYPE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </NativeSelect>
        </div>

        {type === "supabase" ? (
          <div className="space-y-2">
            <Label htmlFor="resource-file">File</Label>
            <Input
              id="resource-file"
              name="file"
              type="file"
              accept={UPLOAD_ACCEPT}
              required
              aria-describedby="resource-file-hint"
            />
            <FormFieldError errors={errors?.fileName ?? errors?.fileSize ?? errors?.file} />
            <p id="resource-file-hint" className="text-xs text-muted-foreground">
              PDF, picture, audio, video, sheet music, text, or Office document, up to 25 MB.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            <Label htmlFor="resource-url">Web address</Label>
            <Input
              id="resource-url"
              name="url"
              type="url"
              placeholder="https://..."
              required
            />
            <FormFieldError errors={errors?.url} />
          </div>
        )}

        <DialogFooter>
          <SubmitButton pending={pending} pendingLabel="Adding...">
            Add resource
          </SubmitButton>
        </DialogFooter>
      </form>
    </FormDialog>
  )
}
