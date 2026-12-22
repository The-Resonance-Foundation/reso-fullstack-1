"use client"

import { useState } from "react"
import Link from "next/link"
import { HeartHandshake, NotebookPen, UserPlus } from "lucide-react"
import {
  transferToParentAccount,
  updateOnboardingNote,
} from "@/app/actions/account"
import { ConfirmActionButton } from "@/components/forms/confirm-action-button"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { FormFieldError } from "@/components/forms/form-field-error"
import { useFormAction } from "@/components/forms/use-form-action"
import { NativeSelect } from "@/components/forms/native-select"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { routes } from "@/lib/routes"
import type { Chapter } from "@/types/database"

function OnboardingNoteCard({ initialNote }: { initialNote: string | null }) {
  const { state, pending, onSubmit } = useFormAction(updateOnboardingNote)

  return (
    <Card className="animate-fade-up">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <NotebookPen className="h-4 w-4 text-primary" aria-hidden />
          Leave a note for the administrators
        </CardTitle>
        <CardDescription>
          Already part of the organization, or told you would be onboarded
          directly? Write a short note here. Administrators see it next to your
          name when they give out roles.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="space-y-3">
          <div className="space-y-2">
            <Label htmlFor="onboarding-note" className="sr-only">
              Note for administrators
            </Label>
            <Textarea
              id="onboarding-note"
              name="note"
              rows={3}
              maxLength={500}
              defaultValue={initialNote ?? ""}
              placeholder='For example: "I am the new treasurer for the Dallas chapter. Please give me my officer role."'
            />
            <FormFieldError errors={state?.errors?.note} />
          </div>
          <Button type="submit" variant="secondary" disabled={pending}>
            {pending ? "Saving..." : "Save note"}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}

function ParentTransferCard({ chapters }: { chapters: Chapter[] }) {
  const [chapterId, setChapterId] = useState("")
  const chapterName = chapters.find((chapter) => chapter.id === chapterId)?.name

  return (
    <Card className="animate-fade-up">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <HeartHandshake className="h-4 w-4 text-primary" aria-hidden />
          Here as a parent?
        </CardTitle>
        <CardDescription>
          Pick your chapter to turn this into a parent account. Then you can
          enroll your children right away. Every lesson is free.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="space-y-2">
          <Label htmlFor="parent-chapterId">Chapter</Label>
          <NativeSelect
            id="parent-chapterId"
            value={chapterId}
            onChange={(event) => setChapterId(event.target.value)}
          >
            <option value="" disabled>
              Select chapter
            </option>
            {chapters.map((chapter) => (
              <option key={chapter.id} value={chapter.id}>
                {chapter.name}
              </option>
            ))}
          </NativeSelect>
        </div>
        <ConfirmActionButton
          trigger={
            <Button disabled={!chapterId}>Make this a parent account</Button>
          }
          title="Make this a parent account?"
          description={`You will be a parent in the ${chapterName} chapter, so you can enroll your children and request lessons. An administrator can change this later.`}
          confirmLabel="Yes, I am a parent"
          destructive={false}
          action={transferToParentAccount}
          fields={{ chapterId }}
        />
      </CardContent>
    </Card>
  )
}

export function GuestOverview({
  chapters,
  initialNote,
}: {
  chapters: Chapter[]
  initialNote: string | null
}) {
  return (
    <div className="space-y-4">
      <Card className="animate-fade-up border-primary/20">
        <CardHeader>
          <CardTitle className="text-lg">Welcome to the Resonance portal</CardTitle>
          <CardDescription>
            Your account works, but it doesn&apos;t have a role yet. Apply for a
            position, or use one of the options below.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild>
            <Link href={routes.portal.applications}>
              <UserPlus className="h-4 w-4" aria-hidden />
              Browse open positions
            </Link>
          </Button>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <OnboardingNoteCard initialNote={initialNote} />
        <ParentTransferCard chapters={chapters} />
      </div>
    </div>
  )
}
