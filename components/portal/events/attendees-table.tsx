"use client"

import type { ColumnDef } from "@tanstack/react-table"
import { Users } from "lucide-react"
import { recordAttendance } from "@/app/actions/events"
import { useFormAction } from "@/components/forms/use-form-action"
import { RsvpBadge } from "@/components/portal/events/rsvp-badge"
import { StatusBadge } from "@/components/portal/status-badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { DataTable } from "@/components/ui/data-table"
import { EmptyState } from "@/components/ui/empty-state"
import type { EventAttendee, EventWithMeta } from "@/lib/data/events"
import { formatTime } from "@/lib/format/date"
import { initials } from "@/lib/utils"

function CheckInButton({ eventId, attendee }: { eventId: string; attendee: EventAttendee }) {
  const { pending, onSubmit } = useFormAction(recordAttendance)
  return (
    <form onSubmit={onSubmit}>
      <input type="hidden" name="eventId" value={eventId} />
      <input type="hidden" name="userId" value={attendee.userId} />
      <Button
        type="submit"
        size="sm"
        variant="outline"
        disabled={pending}
        aria-label={`Check in ${attendee.fullName}`}
      >
        {pending ? "Checking in..." : "Check in"}
      </Button>
    </form>
  )
}

function attendeeColumns(event: EventWithMeta): ColumnDef<EventAttendee>[] {
  const canCheckIn = event.status === "published" || event.status === "completed"
  return [
    {
      accessorKey: "fullName",
      header: "Name",
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <Avatar className="h-7 w-7">
            <AvatarFallback className="text-xs">{initials(row.original.fullName)}</AvatarFallback>
          </Avatar>
          <span className="font-medium">{row.original.fullName}</span>
        </div>
      ),
    },
    {
      accessorKey: "rsvpStatus",
      header: "RSVP",
      cell: ({ row }) => <RsvpBadge status={row.original.rsvpStatus} />,
    },
    {
      id: "checkIn",
      header: "At the event",
      enableSorting: false,
      cell: ({ row: { original: attendee } }) => {
        if (attendee.checkedInAt) {
          return (
            <StatusBadge status="completed" label={`Here at ${formatTime(attendee.checkedInAt)}`} />
          )
        }
        return canCheckIn && attendee.rsvpStatus !== "declined" ? (
          <CheckInButton eventId={event.id} attendee={attendee} />
        ) : null
      },
    },
  ]
}

export function AttendeesTable({ event }: { event: EventWithMeta }) {
  return (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold">Attendees</h3>
      <DataTable
        columns={attendeeColumns(event)}
        data={event.attendees}
        searchPlaceholder="Search attendees"
        emptyState={
          <EmptyState
            icon={<Users aria-hidden />}
            title="No RSVPs yet"
            description="People show up here once they answer."
          />
        }
      />
    </div>
  )
}
