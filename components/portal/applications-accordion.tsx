"use client"

import { Clock } from "lucide-react"
import { submitStaffApplication } from "@/app/actions/staff-applications"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { useFormAction } from "@/components/forms/use-form-action"
import { StatusBadge } from "@/components/portal/status-badge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { NativeSelect } from "@/components/forms/native-select"
import { FormFieldError } from "@/components/forms/form-field-error"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { formatDate } from "@/lib/format/date"
import type { Applicant, Chapter } from "@/types/database"
import type { ApplicantType, AppRole } from "@/types/enums"

type Position = {
  key: string
  label: string
  type: ApplicantType
  requestedRole: AppRole | null
  scope: "chapter" | "corporate"
  blurb: string
  showInstrument?: boolean
}

const POSITIONS: Position[] = [
  {
    key: "tutor",
    label: "Tutor",
    type: "tutor",
    requestedRole: null,
    scope: "chapter",
    showInstrument: true,
    blurb: "Teach free music lessons to students in your chapter.",
  },
  {
    key: "volunteer",
    label: "Volunteer",
    type: "volunteer",
    requestedRole: null,
    scope: "chapter",
    blurb: "Perform or help out at your chapter's events.",
  },
  {
    key: "chapter_officer",
    label: "Chapter Officer",
    type: "officer",
    requestedRole: "chapter_officer",
    scope: "chapter",
    blurb:
      "Help run a chapter: applicants, families, events, and tutors.",
  },
  {
    key: "chapter_president",
    label: "Chapter President",
    type: "officer",
    requestedRole: "chapter_president",
    scope: "chapter",
    blurb: "Lead a chapter. Appointed by the board of directors.",
  },
  {
    key: "corporate_officer",
    label: "Corporate Officer",
    type: "officer",
    requestedRole: "corporate_officer",
    scope: "corporate",
    blurb:
      "Run events for the whole organization. Appointed by the board of directors.",
  },
  {
    key: "program_administrator",
    label: "Program Administrator",
    type: "officer",
    requestedRole: "program_administrator",
    scope: "corporate",
    blurb: "Run programs and support families in every chapter.",
  },
]

/** One application of each type can be open, so one officer position at a time. */
function openApplicationFor(applications: Applicant[], { type }: Position) {
  return applications.find(
    (app) => app.type === type && (app.stage === "interested" || app.stage === "applied")
  )
}

function AlreadyApplied({
  application,
  samePosition,
}: {
  application: Applicant
  samePosition: boolean
}) {
  return (
    <p className="flex items-center gap-2 text-sm text-muted-foreground">
      <Clock className="h-4 w-4 shrink-0" aria-hidden />
      {samePosition
        ? `You applied on ${formatDate(application.created_at)}. You will get an email as soon as it is reviewed.`
        : "You can apply for one officer position at a time. You can apply for this one after your other application is reviewed."}
    </p>
  )
}

function PositionForm({
  position,
  chapters,
}: {
  position: Position
  chapters: Chapter[]
}) {
  const { state, pending, onSubmit } = useFormAction(submitStaffApplication)
  const needsChapter = position.scope === "chapter"

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <input type="hidden" name="type" value={position.type} />
      {position.requestedRole ? (
        <input type="hidden" name="requestedRole" value={position.requestedRole} />
      ) : null}

      {needsChapter ? (
        <div className="space-y-2">
          <Label htmlFor={`${position.key}-chapterId`}>Chapter</Label>
          <NativeSelect
            id={`${position.key}-chapterId`}
            name="chapterId"
            required
            defaultValue=""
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
          <FormFieldError errors={state?.errors?.chapterId} />
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">
          This position serves the whole organization, not one chapter.
        </p>
      )}

      {position.showInstrument ? (
        <div className="space-y-2">
          <Label htmlFor={`${position.key}-instrument`}>Primary instrument</Label>
          <Input id={`${position.key}-instrument`} name="instrument" required />
          <FormFieldError errors={state?.errors?.instrument} />
        </div>
      ) : null}

      <div className="space-y-2">
        <Label htmlFor={`${position.key}-message`}>
          Why are you a good fit? (optional)
        </Label>
        <Textarea id={`${position.key}-message`} name="message" rows={3} />
        <FormFieldError errors={state?.errors?.message} />
      </div>

      <Button
        type="submit"
        disabled={pending || (needsChapter && chapters.length === 0)}
      >
        {pending ? "Submitting..." : "Submit application"}
      </Button>
    </form>
  )
}

export function ApplicationsAccordion({
  chapters,
  applications,
}: {
  chapters: Chapter[]
  applications: Applicant[]
}) {
  return (
    <Accordion type="single" collapsible className="w-full">
      {POSITIONS.map((position) => {
        const open = openApplicationFor(applications, position)
        const samePosition = open?.requested_role === position.requestedRole
        return (
          <AccordionItem key={position.key} value={position.key}>
            <AccordionTrigger className="gap-3 hover:no-underline">
              <span className="flex min-w-0 flex-1 flex-col gap-0.5 text-left">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-foreground">
                    {position.label}
                  </span>
                  <Badge variant="outline">
                    {position.scope === "chapter" ? "One chapter" : "Whole organization"}
                  </Badge>
                  {open && samePosition ? (
                    <StatusBadge status="pending" label="Waiting for review" />
                  ) : null}
                </span>
                <span className="text-xs font-normal text-muted-foreground">
                  {position.blurb}
                </span>
              </span>
            </AccordionTrigger>
            <AccordionContent>
              {open ? (
                <AlreadyApplied application={open} samePosition={samePosition} />
              ) : (
                <PositionForm position={position} chapters={chapters} />
              )}
            </AccordionContent>
          </AccordionItem>
        )
      })}
    </Accordion>
  )
}
