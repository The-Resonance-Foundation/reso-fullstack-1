"use client"

import { useState, useTransition } from "react"
import { CheckCircle2, XCircle } from "lucide-react"
import { cancelLessonRequest, decideLessonRequest } from "@/app/actions/lesson-requests"
import { ConfirmActionButton } from "@/components/forms/confirm-action-button"
import { runAction } from "@/components/forms/run-action"
import { StatusBadge } from "@/components/portal/status-badge"
import { RequestLessonDialog } from "@/components/portal/request-lesson-dialog"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { formatDateTime } from "@/lib/format/date"
import type { ParentRequestContext } from "@/lib/data/lesson-requests"
import type { LessonRequest } from "@/types/database"

function CancelRequestButton({ requestId }: { requestId: string }) {
  return (
    <ConfirmActionButton
      trigger={
        <Button size="sm" variant="outline">
          Cancel
        </Button>
      }
      title="Cancel this lesson request?"
      description="The tutor will no longer see it."
      confirmLabel="Cancel request"
      action={cancelLessonRequest}
      fields={{ requestId }}
    />
  )
}

const REQUESTS_SHOWN_FIRST = 8

export function ParentLessonRequestsSection({
  requests,
  context,
}: {
  requests: LessonRequest[]
  context: ParentRequestContext
}) {
  const [showAll, setShowAll] = useState(false)
  const visible = showAll ? requests : requests.slice(0, REQUESTS_SHOWN_FIRST)
  if (!context.students.length && !requests.length) return null

  return (
    <Card className="animate-fade-up">
      <CardHeader className="gap-4 space-y-0 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1.5">
          <CardTitle className="text-base">Lesson requests</CardTitle>
          <CardDescription>
            Ask for one of your tutor&rsquo;s weekly times. Lessons go on the calendar
            once the tutor approves.
          </CardDescription>
        </div>
        {context.students.length ? <RequestLessonDialog context={context} /> : null}
      </CardHeader>
      {visible.length ? (
        <CardContent className="space-y-2">
          {visible.map((r) => (
            <div
              key={r.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-3 text-sm"
            >
              <div className="min-w-0">
                <p className="font-medium">
                  {r.students
                    ? `${r.students.first_name} ${r.students.last_name}`
                    : "Student"}{" "}
                  · {formatDateTime(r.requested_start)}
                </p>
                <p className="text-xs text-muted-foreground">with {r.tutor_name}</p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={r.status} />
                {r.status === "pending" ? <CancelRequestButton requestId={r.id} /> : null}
              </div>
            </div>
          ))}
          {visible.length < requests.length ? (
            <Button variant="outline" size="sm" onClick={() => setShowAll(true)}>
              Show {requests.length - visible.length} more
            </Button>
          ) : null}
        </CardContent>
      ) : null}
    </Card>
  )
}

function DecideButtons({ requestId }: { requestId: string }) {
  const [approving, startApproving] = useTransition()

  async function decide(decision: "approved" | "declined") {
    await runAction(decideLessonRequest, { requestId, decision })
  }

  return (
    <div className="flex items-center gap-2">
      <Button
        size="sm"
        disabled={approving}
        onClick={() => startApproving(() => decide("approved"))}
      >
        <CheckCircle2 aria-hidden />
        {approving ? "Approving..." : "Approve"}
      </Button>
      <ConfirmActionButton
        trigger={
          <Button size="sm" variant="outline" disabled={approving}>
            <XCircle aria-hidden />
            Decline
          </Button>
        }
        title="Decline this lesson request?"
        description="We let the parent know, and they can ask for a different time."
        confirmLabel="Decline"
        action={decideLessonRequest}
        fields={{ requestId, decision: "declined" }}
      />
    </div>
  )
}

export function TutorLessonRequestQueue({ requests }: { requests: LessonRequest[] }) {
  const pendingRequests = requests.filter((r) => r.status === "pending")
  if (!pendingRequests.length) return null

  return (
    <Card className="animate-fade-up border-warning/40">
      <CardHeader>
        <CardTitle className="text-base">Lesson requests</CardTitle>
        <CardDescription>
          Parents asked for these times. Approving one adds the lesson to your
          schedule.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {pendingRequests.map((r) => (
          <div
            key={r.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-3 text-sm"
          >
            <div className="min-w-0">
              <p className="font-medium">
                {r.students
                  ? `${r.students.first_name} ${r.students.last_name}`
                  : "Student"}{" "}
                · {formatDateTime(r.requested_start)}
              </p>
              <p className="text-xs text-muted-foreground">
                Asked by {r.parent_name}
              </p>
              {r.note ? <p className="mt-1 whitespace-pre-line text-sm">{r.note}</p> : null}
            </div>
            <DecideButtons requestId={r.id} />
          </div>
        ))}
      </CardContent>
    </Card>
  )
}
