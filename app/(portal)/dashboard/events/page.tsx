import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { CreateEventDialog } from "@/components/portal/events/create-event-dialog"
import { EventsList } from "@/components/portal/events/events-list"
import { PageHeader } from "@/components/portal/page-header"
import {
  canAccessPortalFeatures,
  canManageAnyEvents,
  canManageEvents,
} from "@/lib/auth/permissions"
import { getManagedChapters } from "@/lib/data/chapters"
import { addRsvps, getEventsForManager, getEventsForUser } from "@/lib/data/events"

export const metadata: Metadata = {
  title: "Events",
  description: "Chapter and organization events.",
}

export default async function EventsPage() {
  const [hasRole, canManage, canInviteEveryone] = await Promise.all([
    canAccessPortalFeatures(),
    canManageAnyEvents(),
    canManageEvents(null),
  ])
  if (!hasRole) redirect("/dashboard")

  const [events, chapters] = await Promise.all([
    canManage ? getEventsForManager() : getEventsForUser(),
    getManagedChapters(),
  ])

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <PageHeader
        title="Events"
        description="Recitals, meetings, and chapter gatherings."
        actions={
          canManage ? (
            <CreateEventDialog chapters={chapters} canInviteEveryone={canInviteEveryone} />
          ) : null
        }
      />

      <EventsList events={await addRsvps(events)} canManage={canManage} />
    </div>
  )
}
