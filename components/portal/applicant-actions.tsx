"use client"

import { useState, useTransition } from "react"
import { toast } from "sonner"
import { MoreHorizontal } from "lucide-react"
import { deleteApplicant, updateApplicantStage } from "@/app/actions/applicant-pipeline"
import { acceptAndProvisionApplicant, rejectApplicant } from "@/app/actions/provision"
import { runAction, toFormData, toastResult } from "@/components/forms/run-action"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Spinner } from "@/components/ui/spinner"
import { nextApplicantStages, roleForApplicant } from "@/lib/auth/applicant-roles"
import { celebrate } from "@/lib/celebrate"
import type { Applicant } from "@/types/database"
import type { ApplicantStage } from "@/types/enums"
import { ROLE_LABELS } from "@/types/roles"

const STAGE_LABELS: Record<ApplicantStage, string> = {
  interested: "Interested",
  applied: "Applied",
  accepted: "Accepted",
  active: "Active",
  alumni: "Alumni",
  rejected: "Rejected",
}

const applicantFields = (applicant: Applicant) => ({ applicantId: applicant.id })

const moveToStage = (applicant: Applicant, stage: ApplicantStage) =>
  updateApplicantStage(undefined, toFormData({ ...applicantFields(applicant), stage }))

/** Accept and reject only take "applied", so older "interested" rows move there first. */
async function ensureApplied(applicant: Applicant) {
  if (applicant.stage === "applied") return true
  const result = await moveToStage(applicant, "applied")
  if (!result?.success) toast.error(result?.message ?? "Could not update this application.")
  return Boolean(result?.success)
}

async function accept(applicant: Applicant) {
  if (!(await ensureApplied(applicant))) return
  const result = await acceptAndProvisionApplicant(
    undefined,
    toFormData(applicantFields(applicant))
  )
  toastResult(result)
  if (result?.success) celebrate()
}

async function reject(applicant: Applicant) {
  if (!(await ensureApplied(applicant))) return
  await runAction(rejectApplicant, applicantFields(applicant))
}

/** Accept and Reject, for an application nobody has decided on yet. */
export function ReviewActions({ applicant }: { applicant: Applicant }) {
  const role = roleForApplicant(applicant)
  return (
    <>
      <ConfirmDialog
        trigger={<Button size="sm">Accept</Button>}
        title={`Accept ${applicant.full_name}?`}
        description={`They get the ${role ? ROLE_LABELS[role] : ""} role right away, and an email to let them know.`}
        confirmLabel="Accept"
        destructive={false}
        onConfirm={() => accept(applicant)}
      />
      <ConfirmDialog
        trigger={
          <Button size="sm" variant="outline">
            Reject
          </Button>
        }
        title={`Reject ${applicant.full_name}?`}
        description="They get an email to let them know. You can't undo this."
        confirmLabel="Reject"
        onConfirm={() => reject(applicant)}
      />
    </>
  )
}

/** Menu for an application that has already been decided. */
export function DecidedActions({ applicant }: { applicant: Applicant }) {
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [busy, startTransition] = useTransition()
  const stages = nextApplicantStages(applicant.stage)
  const hasRole = applicant.stage === "active"

  function changeStage(stage: ApplicantStage) {
    startTransition(async () => toastResult(await moveToStage(applicant, stage)))
  }

  function remove() {
    startTransition(async () => {
      await runAction(deleteApplicant, applicantFields(applicant))
      setDeleteOpen(false)
    })
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`More actions for ${applicant.full_name}`}
            disabled={busy}
          >
            <MoreHorizontal className="h-4 w-4" aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {stages.map((stage) => (
            <DropdownMenuItem key={stage} onSelect={() => changeStage(stage)}>
              Move to {STAGE_LABELS[stage]}
            </DropdownMenuItem>
          ))}
          {stages.length > 0 ? <DropdownMenuSeparator /> : null}
          <DropdownMenuItem
            onSelect={() => setDeleteOpen(true)}
            className="text-destructive focus:text-destructive"
          >
            Delete application
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={deleteOpen} onOpenChange={(next) => !busy && setDeleteOpen(next)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this application?</AlertDialogTitle>
            <AlertDialogDescription>
              {hasRole
                ? `This deletes the application only. ${applicant.full_name} keeps the role they got from it, which you can remove on the Roles page.`
                : `This deletes the application from ${applicant.full_name}. They can still sign in.`}{" "}
              You can&apos;t undo this.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
            <Button variant="destructive" disabled={busy} onClick={remove}>
              {busy ? <Spinner size="sm" /> : null}
              Delete
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
