"use client"

import { useId } from "react"
import { Megaphone, Pencil, Trash2 } from "lucide-react"
import {
  deleteAnnouncement,
  publishAnnouncement,
  updateAnnouncement,
} from "@/app/actions/announcements"
import { ConfirmActionButton } from "@/components/forms/confirm-action-button"
import { FormDialog } from "@/components/forms/form-dialog"
import { FormFieldError } from "@/components/forms/form-field-error"
import { NativeSelect } from "@/components/forms/native-select"
import { SubmitButton } from "@/components/forms/submit-button"
import { useDialogForm } from "@/components/forms/use-dialog-form"
import { useFormAction } from "@/components/forms/use-form-action"
import { Badge } from "@/components/ui/badge"
import { TimeAgo } from "@/components/time-ago"
import { Button } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { celebrate } from "@/lib/celebrate"
import type { ActionState } from "@/lib/actions/state"
import type { Announcement } from "@/types/database"

function AnnouncementFields({
  state,
  announcement,
}: {
  state: ActionState
  announcement?: Announcement
}) {
  const id = useId()
  return (
    <>
      <div className="space-y-2">
        <Label htmlFor={`${id}-title`}>Title</Label>
        <Input id={`${id}-title`} name="title" defaultValue={announcement?.title} required />
        <FormFieldError errors={state?.errors?.title} />
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${id}-body`}>Message</Label>
        <Textarea
          id={`${id}-body`}
          name="body"
          rows={announcement ? 8 : 5}
          defaultValue={announcement?.body}
          required
        />
        <FormFieldError errors={state?.errors?.body} />
      </div>
    </>
  )
}

export function AnnouncementComposer({
  chapters,
  canPostToEveryone,
}: {
  chapters: { id: string; name: string }[]
  canPostToEveryone: boolean
}) {
  const { state, pending, onSubmit } = useFormAction(publishAnnouncement, {
    onSuccess: () => celebrate(),
  })

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="chapterId">Who should see it</Label>
        <NativeSelect id="chapterId" name="chapterId">
          {canPostToEveryone ? <option value="">Everyone in the organization</option> : null}
          {chapters.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </NativeSelect>
      </div>
      <AnnouncementFields state={state} />
      <SubmitButton pending={pending} pendingLabel="Publishing...">
        Publish announcement
      </SubmitButton>
    </form>
  )
}

function ManageButtons({ announcement }: { announcement: Announcement }) {
  const { dialog, state, pending, onSubmit } = useDialogForm(updateAnnouncement)
  return (
    <div className="flex flex-wrap gap-2 pt-1">
      <FormDialog
        {...dialog}
        trigger={
          <Button size="sm" variant="outline" aria-label={`Edit ${announcement.title}`}>
            <Pencil aria-hidden />
            Edit
          </Button>
        }
        title="Edit announcement"
        description="The new wording shows right away. Nobody is notified again."
      >
        <form onSubmit={onSubmit} className="space-y-4">
          <input type="hidden" name="id" value={announcement.id} />
          <AnnouncementFields state={state} announcement={announcement} />
          <SubmitButton pending={pending} pendingLabel="Saving...">
            Save changes
          </SubmitButton>
        </form>
      </FormDialog>
      <ConfirmActionButton
        trigger={
          <Button
            size="sm"
            variant="destructiveOutline"
            aria-label={`Delete ${announcement.title}`}
          >
            <Trash2 aria-hidden />
            Delete
          </Button>
        }
        title="Delete this announcement?"
        description="It disappears from everyone's announcements. Emails already sent can't be taken back."
        confirmLabel="Delete"
        action={deleteAnnouncement}
        fields={{ id: announcement.id }}
      />
    </div>
  )
}

export function AnnouncementList({
  announcements,
  editableIds = [],
}: {
  announcements: Announcement[]
  /** The ones this member may edit and delete here. */
  editableIds?: string[]
}) {
  if (!announcements.length) {
    return (
      <EmptyState
        icon={<Megaphone aria-hidden />}
        title="No announcements yet"
        description="Chapter and organization-wide announcements will appear here."
      />
    )
  }

  return (
    <ul className="space-y-3">
      {announcements.map((a, index) => (
        <li
          key={a.id}
          className="animate-fade-up rounded-xl border border-border bg-card p-4"
          style={{ "--stagger-index": index } as React.CSSProperties}
        >
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
              <Megaphone className="h-4 w-4 text-primary" aria-hidden />
            </span>
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-medium">{a.title}</p>
                <Badge variant="secondary" className="shrink-0">
                  {a.chapters?.name ?? "Everyone"}
                </Badge>
              </div>
              <p className="whitespace-pre-line text-sm text-muted-foreground">{a.body}</p>
              <p className="text-xs text-muted-foreground"><TimeAgo at={a.published_at} /></p>
              {editableIds.includes(a.id) ? <ManageButtons announcement={a} /> : null}
            </div>
          </div>
        </li>
      ))}
    </ul>
  )
}
