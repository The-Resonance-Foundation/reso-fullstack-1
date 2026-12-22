"use client"

import { useTransition } from "react"
import { acceptStudent, rejectStudent } from "@/app/actions/student-review"
import { ConfirmActionButton } from "@/components/forms/confirm-action-button"
import { runAction } from "@/components/forms/run-action"
import { Button } from "@/components/ui/button"

type StudentReviewActionsProps = {
  studentId: string
  status: string
  studentName: string
}

export function StudentReviewActions({
  studentId,
  status,
  studentName,
}: StudentReviewActionsProps) {
  const [accepting, startAccepting] = useTransition()

  if (status !== "pending") return null

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        size="sm"
        disabled={accepting}
        onClick={() =>
          startAccepting(() => runAction(acceptStudent, { studentId }))
        }
      >
        {accepting ? "Accepting..." : "Accept"}
      </Button>
      <ConfirmActionButton
        trigger={
          <Button size="sm" variant="outline">
            Reject
          </Button>
        }
        title={`Reject ${studentName}?`}
        description="This turns down the enrollment and emails the parent to let them know."
        confirmLabel="Reject"
        action={rejectStudent}
        fields={{ studentId }}
      />
    </div>
  )
}
