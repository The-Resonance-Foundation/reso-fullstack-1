"use client"

import type { ColumnDef } from "@tanstack/react-table"
import { Clock, Trash2 } from "lucide-react"
import { deletePendingVolunteerHours } from "@/app/actions/volunteer-hours"
import { ConfirmActionButton } from "@/components/forms/confirm-action-button"
import { StatusBadge } from "@/components/portal/status-badge"
import { EditHourDialog } from "@/components/portal/volunteer-hour-forms"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { DataTable } from "@/components/ui/data-table"
import { EmptyState } from "@/components/ui/empty-state"
import { formatDateOnly } from "@/lib/format/date"
import { HOUR_CATEGORY_LABELS } from "@/lib/volunteer/categories"
import type { VolunteerHour } from "@/types/database"

function StatusCell({ hour }: { hour: VolunteerHour }) {
  return (
    <div className="space-y-1">
      <StatusBadge status={hour.status} />
      {hour.status === "rejected" && hour.rejection_reason ? (
        <p className="max-w-xs text-xs md:min-w-40 text-muted-foreground">{hour.rejection_reason}</p>
      ) : null}
    </div>
  )
}

function DeleteHourAction({ hour }: { hour: VolunteerHour }) {
  return (
    <ConfirmActionButton
      trigger={
        <Button size="sm" variant="destructiveOutline">
          <Trash2 className="h-3.5 w-3.5" aria-hidden />
          Remove
        </Button>
      }
      title="Remove this entry?"
      description={`This permanently deletes your ${hour.hours} hour entry from ${formatDateOnly(hour.activity_date)}.`}
      confirmLabel="Remove"
      action={deletePendingVolunteerHours}
      fields={{ id: hour.id }}
    />
  )
}

function buildHistoryColumns(): ColumnDef<VolunteerHour>[] {
  return [
    {
      id: "activityDate",
      header: "Date",
      accessorFn: (row) => row.activity_date,
      cell: ({ row }) => formatDateOnly(row.original.activity_date),
    },
    {
      id: "category",
      header: "Category",
      accessorFn: (row) => HOUR_CATEGORY_LABELS[row.category],
      enableGlobalFilter: false,
      cell: ({ row }) => (
        <Badge variant="secondary">
          {HOUR_CATEGORY_LABELS[row.original.category]}
        </Badge>
      ),
    },
    {
      id: "hours",
      header: "Hours",
      accessorFn: (row) => row.hours,
      enableGlobalFilter: false,
    },
    {
      id: "status",
      header: "Status",
      accessorFn: (row) => row.status,
      enableGlobalFilter: false,
      cell: ({ row }) => <StatusCell hour={row.original} />,
    },
    {
      id: "actions",
      header: "",
      enableSorting: false,
      enableGlobalFilter: false,
      cell: ({ row }) =>
        row.original.status === "pending" ? (
          <div className="flex flex-wrap justify-end gap-2">
            <EditHourDialog hour={row.original} />
            <DeleteHourAction hour={row.original} />
          </div>
        ) : null,
    },
  ]
}

export function VolunteerHoursList({ hours }: { hours: VolunteerHour[] }) {
  const columns = buildHistoryColumns()

  return (
    <DataTable
      columns={columns}
      data={hours}
      emptyState={
        <EmptyState
          icon={<Clock aria-hidden />}
          title="No volunteer hours yet"
          description="Log your first entry above. Your chapter president or the organization reviews it, then you get a certificate."
        />
      }
    />
  )
}
