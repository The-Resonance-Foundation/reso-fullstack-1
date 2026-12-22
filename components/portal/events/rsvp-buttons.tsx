"use client"

import { useTransition } from "react"
import { submitRsvp } from "@/app/actions/events"
import { toastResult, toFormData } from "@/components/forms/run-action"
import { RSVP_LABELS } from "@/components/portal/events/rsvp-badge"
import { celebrate } from "@/lib/celebrate"
import { cn } from "@/lib/utils"
import { RSVP_STATUSES, type RsvpStatus } from "@/types/enums"

export function RsvpButtons({
  eventId,
  current,
}: {
  eventId: string
  current: RsvpStatus | null
}) {
  const [pending, startTransition] = useTransition()

  function answer(status: RsvpStatus) {
    startTransition(async () => {
      const result = await submitRsvp(undefined, toFormData({ eventId, status }))
      toastResult(result)
      if (result?.success && status === "going") celebrate()
    })
  }

  return (
    <div
      role="group"
      aria-labelledby="your-rsvp"
      className="inline-flex flex-wrap gap-1 rounded-full border border-border bg-muted p-1"
    >
      {RSVP_STATUSES.map((status) => (
        <button
          key={status}
          type="button"
          aria-pressed={current === status}
          disabled={pending}
          onClick={() => answer(status)}
          className={cn(
            "rounded-full px-4 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
            current === status
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-muted-foreground hover:bg-card hover:text-foreground"
          )}
        >
          {RSVP_LABELS[status]}
        </button>
      ))}
    </div>
  )
}
