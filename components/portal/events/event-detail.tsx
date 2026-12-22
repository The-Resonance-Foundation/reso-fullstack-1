import { Clock, MapPin } from "lucide-react"
import { CapacityBar } from "@/components/portal/events/capacity-bar"
import { EventManagerTools } from "@/components/portal/events/event-manager-tools"
import { RsvpBadge } from "@/components/portal/events/rsvp-badge"
import { RsvpButtons } from "@/components/portal/events/rsvp-buttons"
import { StatusBadge } from "@/components/portal/status-badge"
import { Badge } from "@/components/ui/badge"
import type { EventWithMeta } from "@/lib/data/events"
import { formatTimeRange, hasPassed } from "@/lib/format/date"

/** Why nobody can answer right now, or null when RSVPs are open. */
function whyRsvpClosed(event: EventWithMeta) {
  if (event.status === "cancelled") return "This event was cancelled."
  if (event.status === "completed" || hasPassed(event.ends_at)) return "This event is over."
  if (event.status === "draft") return "RSVPs open when the event is published."
  return null
}

function YourRsvp({ event }: { event: EventWithMeta }) {
  const answer = event.userRsvp?.status ?? null
  const closed = whyRsvpClosed(event)

  return (
    <div className="space-y-2">
      <h2 id="your-rsvp" className="text-sm font-medium">
        Your RSVP
      </h2>
      {closed ? (
        <div className="flex flex-wrap items-center gap-2">
          <RsvpBadge status={answer} />
          <p className="text-sm text-muted-foreground">{closed}</p>
        </div>
      ) : (
        <RsvpButtons eventId={event.id} current={answer} />
      )}
    </div>
  )
}

export function EventDetail({
  event,
  canManage,
}: {
  event: EventWithMeta
  canManage: boolean
}) {
  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          {event.status === "published" ? null : <StatusBadge status={event.status} />}
          <Badge variant="secondary">{event.chapters?.name ?? "Everyone"}</Badge>
        </div>
        <h1 className="break-words text-2xl font-bold sm:text-3xl">{event.title}</h1>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-4 w-4" aria-hidden />
            {formatTimeRange(event.starts_at, event.ends_at)}
          </span>
          {event.location ? (
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4" aria-hidden />
              {event.location}
            </span>
          ) : null}
        </div>
        {event.description ? (
          <p className="whitespace-pre-line text-sm leading-relaxed">{event.description}</p>
        ) : null}
      </div>

      {event.capacity !== null ? (
        <CapacityBar capacity={event.capacity} goingCount={event.goingCount} />
      ) : (
        <p className="text-sm text-muted-foreground">{event.goingCount} going</p>
      )}

      <YourRsvp event={event} />

      {canManage ? <EventManagerTools event={event} /> : null}
    </div>
  )
}
