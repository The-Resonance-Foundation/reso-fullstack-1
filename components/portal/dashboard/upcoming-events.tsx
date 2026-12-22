import Link from "next/link"
import { MapPin, Sparkles } from "lucide-react"
import { DashboardCard } from "@/components/portal/dashboard/dashboard-card"
import type { UpcomingEvent } from "@/lib/data/dashboard"
import { formatDateTime } from "@/lib/format/date"
import { routes } from "@/lib/routes"

export function UpcomingEvents({ events }: { events: UpcomingEvent[] }) {
  return (
    <DashboardCard title="Upcoming events" description="What's next on the calendar">
      <ul className="space-y-2">
        {events.map((event) => (
          <li key={event.id}>
            <Link
              href={`${routes.portal.events}/${event.id}`}
              className="flex items-start gap-3 rounded-lg border border-border px-3 py-2.5 transition-colors hover:border-primary/40 hover:bg-muted/50"
            >
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                <Sparkles className="h-4 w-4 text-primary" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{event.title}</span>
                <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                  {formatDateTime(event.startsAt)}
                  {event.location ? (
                    <span className="inline-flex min-w-0 items-center gap-0.5">
                      <MapPin className="h-3 w-3 shrink-0" aria-hidden />
                      <span className="truncate">{event.location}</span>
                    </span>
                  ) : null}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </DashboardCard>
  )
}
