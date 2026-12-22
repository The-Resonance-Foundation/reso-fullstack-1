import { StatusBadge } from "@/components/portal/status-badge"
import { Badge } from "@/components/ui/badge"
import type { RsvpStatus } from "@/types/enums"

export const RSVP_LABELS: Record<RsvpStatus, string> = {
  going: "Going",
  maybe: "Maybe",
  declined: "Can't go",
}

export function RsvpBadge({ status }: { status: RsvpStatus | null }) {
  if (!status || status === "declined") {
    return <Badge variant="secondary">{status ? RSVP_LABELS[status] : "Not answered"}</Badge>
  }
  return <StatusBadge status={status} label={RSVP_LABELS[status]} />
}
