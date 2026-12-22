import { hasPassed } from "@/lib/format/date"
import type { EventStatus } from "@/types/enums"

/** Spots left, or null when there is no limit. */
export function remainingEventCapacity(capacity: number | null, goingCount: number) {
  return capacity === null ? null : Math.max(0, capacity - goingCount)
}

const NEXT_STATUSES: Record<EventStatus, EventStatus[]> = {
  draft: ["published", "cancelled"],
  published: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
}

export const canChangeEventStatus = (from: EventStatus, to: EventStatus) =>
  NEXT_STATUSES[from].includes(to)

export const canEditEvent = (event: { status: EventStatus; ends_at: string }) =>
  ["draft", "published"].includes(event.status) && !hasPassed(event.ends_at)
