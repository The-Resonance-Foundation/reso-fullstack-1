import Link from "next/link"
import { CalendarOff, Clock, MapPin } from "lucide-react"
import { CapacityBar } from "@/components/portal/events/capacity-bar"
import { RsvpBadge } from "@/components/portal/events/rsvp-badge"
import { StatusBadge } from "@/components/portal/status-badge"
import { EmptyState } from "@/components/ui/empty-state"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { EventWithRsvp } from "@/lib/data/events"
import { formatDate, formatTimeRange, hasPassed } from "@/lib/format/date"
import { routes } from "@/lib/routes"

function DateTile({ iso }: { iso: string }) {
  const [month, day] = formatDate(iso).split(/[ ,]/)
  return (
    <div
      className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-lg border border-border bg-muted/60"
      aria-hidden
    >
      <span className="text-lg font-bold leading-none text-foreground">{day}</span>
      <span className="mt-0.5 text-xs font-medium text-muted-foreground">{month}</span>
    </div>
  )
}

function EventCard({ event, index }: { event: EventWithRsvp; index: number }) {
  return (
    <Link
      href={`${routes.portal.events}/${event.id}`}
      className="animate-fade-up group flex flex-col gap-3 rounded-xl border border-border bg-card p-4 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      style={{ "--stagger-index": index } as React.CSSProperties}
    >
      <div className="flex items-start gap-3">
        <DateTile iso={event.starts_at} />
        <div className="min-w-0 flex-1 space-y-1">
          <h3 className="line-clamp-2 text-base font-semibold leading-tight">{event.title}</h3>
          <p className="truncate text-sm text-muted-foreground">
            {event.chapters?.name ?? "Everyone"}
          </p>
        </div>
      </div>

      <div className="space-y-1 text-sm text-muted-foreground">
        {event.location ? (
          <p className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden />
            <span className="truncate">{event.location}</span>
          </p>
        ) : null}
        <p className="flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden />
          {formatTimeRange(event.starts_at, event.ends_at)}
        </p>
      </div>

      {event.capacity !== null ? (
        <CapacityBar capacity={event.capacity} goingCount={event.goingCount} />
      ) : (
        <p className="text-xs text-muted-foreground">{event.goingCount} going</p>
      )}

      <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
        {event.status === "published" ? null : <StatusBadge status={event.status} />}
        {event.status === "draft" ? null : <RsvpBadge status={event.userRsvpStatus} />}
      </div>
    </Link>
  )
}

function EventGrid({
  events,
  emptyTitle,
  emptyDescription,
}: {
  events: EventWithRsvp[]
  emptyTitle: string
  emptyDescription: string
}) {
  if (!events.length) {
    return (
      <EmptyState
        icon={<CalendarOff aria-hidden />}
        title={emptyTitle}
        description={emptyDescription}
      />
    )
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {events.map((event, index) => (
        <EventCard key={event.id} event={event} index={index} />
      ))}
    </div>
  )
}

export function EventsList({
  events,
  canManage,
}: {
  events: EventWithRsvp[]
  canManage: boolean
}) {
  const soonestFirst = events.toSorted((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at))
  const drafts = soonestFirst.filter((event) => event.status === "draft")
  const shared = soonestFirst.filter((event) => event.status !== "draft")

  return (
    <Tabs defaultValue="upcoming" className="space-y-4">
      <TabsList>
        <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
        <TabsTrigger value="past">Past</TabsTrigger>
        {canManage ? <TabsTrigger value="drafts">Drafts ({drafts.length})</TabsTrigger> : null}
      </TabsList>
      <TabsContent value="upcoming">
        <EventGrid
          events={shared.filter((event) => !hasPassed(event.ends_at))}
          emptyTitle="No upcoming events"
          emptyDescription="Nothing is planned right now. Check back soon."
        />
      </TabsContent>
      <TabsContent value="past">
        <EventGrid
          events={shared.filter((event) => hasPassed(event.ends_at)).toReversed()}
          emptyTitle="No past events"
          emptyDescription="Past recitals and gatherings will show up here."
        />
      </TabsContent>
      {canManage ? (
        <TabsContent value="drafts">
          <EventGrid
            events={drafts}
            emptyTitle="No drafts"
            emptyDescription="Members can't see a draft until you publish it."
          />
        </TabsContent>
      ) : null}
    </Tabs>
  )
}
