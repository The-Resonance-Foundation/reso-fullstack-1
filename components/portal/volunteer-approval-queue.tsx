"use client"

import { useState } from "react"
import type { ColumnDef, RowSelectionState } from "@tanstack/react-table"
import { CheckCircle2 } from "lucide-react"
import { approveVolunteerHours, rejectVolunteerHours } from "@/app/actions/volunteer-hours"
import { FormDialog } from "@/components/forms/form-dialog"
import { ConfirmActionButton } from "@/components/forms/confirm-action-button"
import { FormFieldError } from "@/components/forms/form-field-error"
import { useDialogForm } from "@/components/forms/use-dialog-form"
import { Badge } from "@/components/ui/badge"
import { TimeAgo } from "@/components/time-ago"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { DataTable } from "@/components/ui/data-table"
import { DialogFooter } from "@/components/ui/dialog"
import { EmptyState } from "@/components/ui/empty-state"
import { Label } from "@/components/ui/label"
import { SearchInput } from "@/components/ui/search-input"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { formatDateOnly } from "@/lib/format/date"
import { HOUR_CATEGORY_LABELS } from "@/lib/volunteer/categories"
import { countHours, sumVolunteerHours } from "@/lib/volunteer/totals"
import type { VolunteerHour } from "@/types/database"

const volunteerName = (hour: VolunteerHour) => hour.profiles?.full_name ?? "Volunteer"
const chapterName = (hour: VolunteerHour) => hour.chapters?.name ?? "Whole organization"

/** One group per volunteer and chapter, because each approval issues one certificate. */
function groupHours(hours: VolunteerHour[]) {
  const groups = new Map<string, VolunteerHour[]>()
  for (const hour of hours) {
    const key = `${hour.user_id}:${hour.chapter_id}`
    groups.set(key, [...(groups.get(key) ?? []), hour])
  }
  return [...groups]
}

function ApproveDialog({ hours, trigger }: { hours: VolunteerHour[]; trigger: React.ReactNode }) {
  const total = sumVolunteerHours(hours)
  const entries = hours.length === 1 ? "1 entry" : `${hours.length} entries`

  return (
    <ConfirmActionButton
      trigger={trigger}
      title={`Approve hours for ${volunteerName(hours[0])}?`}
      description={`This approves ${entries} (${countHours(total)}) and issues one certificate for them. You can't undo this.`}
      confirmLabel="Approve"
      destructive={false}
      action={approveVolunteerHours}
      fields={{ hourIds: hours.map((hour) => hour.id), totalHours: String(total) }}
    />
  )
}

function RejectDialog({ hour }: { hour: VolunteerHour }) {
  const { dialog, state, pending, onSubmit } = useDialogForm(rejectVolunteerHours)

  return (
    <FormDialog
      {...dialog}
      trigger={
        <Button size="sm" variant="destructiveOutline">
          Reject
        </Button>
      }
      title="Reject this entry?"
      description={
        <>
          {volunteerName(hour)} will be told why and can log a corrected entry.
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <input type="hidden" name="hourId" value={hour.id} />
        <div className="space-y-2">
          <Label htmlFor={`reason-${hour.id}`}>Reason</Label>
          <Textarea
            id={`reason-${hour.id}`}
            name="reason"
            rows={3}
            required
            placeholder="Explain why these hours can't be approved"
          />
          <FormFieldError errors={state?.errors?.reason} />
        </div>
        <DialogFooter>
          <Button type="submit" variant="destructive" disabled={pending}>
            {pending ? <Spinner size="sm" /> : null}
            {pending ? "Rejecting..." : "Reject entry"}
          </Button>
        </DialogFooter>
      </form>
    </FormDialog>
  )
}

const COLUMNS: ColumnDef<VolunteerHour>[] = [
  {
    id: "select",
    header: "",
    enableSorting: false,
    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        onCheckedChange={(checked) => row.toggleSelected(checked === true)}
        aria-label={`Select ${volunteerName(row.original)}, ${formatDateOnly(row.original.activity_date)}`}
      />
    ),
  },
  {
    accessorKey: "activity_date",
    header: "Date",
    cell: ({ row }) => formatDateOnly(row.original.activity_date),
  },
  {
    accessorKey: "category",
    header: "Category",
    cell: ({ row }) => (
      <Badge variant="secondary">{HOUR_CATEGORY_LABELS[row.original.category]}</Badge>
    ),
  },
  { accessorKey: "hours", header: "Hours" },
  {
    accessorKey: "description",
    header: "What they did",
    enableSorting: false,
    cell: ({ row }) => (
      <p className="min-w-40 max-w-xs whitespace-pre-line text-muted-foreground">
        {row.original.description || "No description"}
      </p>
    ),
  },
  {
    accessorKey: "created_at",
    header: "Submitted",
    cell: ({ row }) => (
      <span className="text-muted-foreground"><TimeAgo at={row.original.created_at} /></span>
    ),
  },
  {
    id: "actions",
    header: "",
    enableSorting: false,
    cell: ({ row }) => (
      <div className="flex justify-end gap-2">
        <ApproveDialog
          hours={[row.original]}
          trigger={
            <Button size="sm" variant="outline">
              Approve
            </Button>
          }
        />
        <RejectDialog hour={row.original} />
      </div>
    ),
  },
]

function VolunteerGroup({ hours }: { hours: VolunteerHour[] }) {
  const [selection, setSelection] = useState<RowSelectionState>({})
  const selected = hours.filter((hour) => selection[hour.id])
  const name = volunteerName(hours[0])

  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0">
        <div className="space-y-1">
          <CardTitle className="text-lg">{name}</CardTitle>
          <CardDescription>
            {chapterName(hours[0])} · {countHours(sumVolunteerHours(hours))} waiting
          </CardDescription>
        </div>
        <ApproveDialog
          hours={selected.length ? selected : hours}
          trigger={
            <Button size="sm">
              {selected.length
                ? `Approve selected (${selected.length})`
                : `Approve all for ${name} (${hours.length})`}
            </Button>
          }
        />
      </CardHeader>
      <CardContent>
        <DataTable
          columns={COLUMNS}
          data={hours}
          getRowId={(hour) => hour.id}
          rowSelection={selection}
          onRowSelectionChange={setSelection}
        />
      </CardContent>
    </Card>
  )
}

export function VolunteerApprovalQueue({ hours }: { hours: VolunteerHour[] }) {
  const [query, setQuery] = useState("")

  if (!hours.length) {
    return (
      <EmptyState
        icon={<CheckCircle2 aria-hidden />}
        title="Nothing to review"
        description="There are no volunteer hours waiting right now."
      />
    )
  }

  const groups = groupHours(hours).filter(([, [first]]) =>
    `${volunteerName(first)} ${chapterName(first)}`.toLowerCase().includes(query.trim().toLowerCase())
  )

  return (
    <section aria-label="Hours waiting for review" className="space-y-4">
      <SearchInput label="Search volunteers or chapters" value={query} onChange={setQuery} />
      {groups.length ? (
        groups.map(([key, entries]) => <VolunteerGroup key={key} hours={entries} />)
      ) : (
        <p className="text-sm text-muted-foreground">No volunteers match your search.</p>
      )}
    </section>
  )
}
