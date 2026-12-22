"use client"

import { useMemo } from "react"
import { Plus, ScrollText } from "lucide-react"
import type { ColumnDef } from "@tanstack/react-table"
import { createAuditLogNote } from "@/app/actions/audit-logs"
import { FormDialog } from "@/components/forms/form-dialog"
import { FormFieldError } from "@/components/forms/form-field-error"
import { useDialogForm } from "@/components/forms/use-dialog-form"
import { Badge } from "@/components/ui/badge"
import { TimeAgo } from "@/components/time-ago"
import { Button } from "@/components/ui/button"
import { DialogFooter } from "@/components/ui/dialog"
import { DataTable } from "@/components/ui/data-table"
import { EmptyState } from "@/components/ui/empty-state"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { formatDateTime } from "@/lib/format/date"
import type { AuditLog } from "@/types/database"

export type AuditLogRow = AuditLog & { chapter_name: string | null }

/** "donation_manual" -> "Donation manual" */
function actionLabel(action: string) {
  const words = action.replaceAll("_", " ")
  return words.charAt(0).toUpperCase() + words.slice(1)
}

export function AuditLogsDataTable({ logs }: { logs: AuditLogRow[] }) {
  const columns = useMemo<ColumnDef<AuditLogRow>[]>(
    () => [
      {
        accessorKey: "created_at",
        header: "Time",
        cell: ({ row }) => (
          <span title={formatDateTime(row.original.created_at)}>
            <TimeAgo at={row.original.created_at} />
          </span>
        ),
      },
      {
        accessorKey: "actor_name",
        header: "Who",
        cell: ({ row }) => row.original.actor_name ?? "System",
      },
      {
        accessorKey: "action",
        header: "Type",
        cell: ({ row }) => <Badge variant="outline">{actionLabel(row.original.action)}</Badge>,
      },
      {
        accessorKey: "summary",
        header: "What happened",
        cell: ({ row }) => (
          <div className="max-w-md whitespace-normal">{row.original.summary}</div>
        ),
      },
      {
        accessorKey: "chapter_name",
        header: "Chapter",
        cell: ({ row }) => row.original.chapter_name ?? "Whole organization",
      },
    ],
    []
  )

  return (
    <DataTable
      columns={columns}
      data={logs}
      searchPlaceholder="Search this page"
      pageSize={logs.length}
      emptyState={
        <EmptyState
          icon={<ScrollText aria-hidden />}
          title="Nothing here yet"
          description="Donations, role changes, and notes will show up here."
        />
      }
    />
  )
}

export function AuditNoteDialog() {

  const { dialog, state, pending, onSubmit } = useDialogForm(createAuditLogNote)

  return (
    <FormDialog
      {...dialog}
      trigger={
        <Button size="sm">
          <Plus aria-hidden />
          Add note
        </Button>
      }
      title="Add a note"
      description="Notes stay in the log for good. They can&apos;t be edited or deleted."
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="summary">Note</Label>
          <Textarea
            id="summary"
            name="summary"
            rows={4}
            required
            placeholder="What should be on record?"
          />
          <FormFieldError errors={state?.errors?.summary} />
        </div>
        <DialogFooter>
          <Button type="submit" disabled={pending}>
            {pending ? "Saving..." : "Add note"}
          </Button>
        </DialogFooter>
      </form>
    </FormDialog>
  )
}
