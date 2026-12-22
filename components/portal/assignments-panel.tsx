"use client"

import { useMemo, useTransition } from "react"
import { CheckCircle2, ClipboardList } from "lucide-react"
import type { ColumnDef } from "@tanstack/react-table"
import { updateAssignmentStatus } from "@/app/actions/assignments"
import { runAction } from "@/components/forms/run-action"
import { useFormAction } from "@/components/forms/use-form-action"
import { StatusBadge } from "@/components/portal/status-badge"
import { CreateAssignmentDialog } from "@/components/portal/create-assignment-dialog"
import { Button } from "@/components/ui/button"
import { DataTable } from "@/components/ui/data-table"
import { EmptyState } from "@/components/ui/empty-state"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { dateKey, formatDateOnly } from "@/lib/format/date"
import type { Assignment, Student } from "@/types/database"
import { ASSIGNMENT_STATUSES, type AssignmentStatus } from "@/types/enums"

const STATUS_LABELS: Record<AssignmentStatus, string> = {
  assigned: "Assigned",
  submitted: "Submitted",
  completed: "Completed",
}

function studentName({ students }: Assignment) {
  return students ? `${students.first_name} ${students.last_name}` : "Student"
}

function isOverdue({ due_date, status }: Assignment) {
  return due_date !== null && status !== "completed" && due_date < dateKey()
}

export function DueDate({ assignment }: { assignment: Assignment }) {
  if (!assignment.due_date) return <span className="text-muted-foreground">No due date</span>
  const overdue = isOverdue(assignment)
  return (
    <span className={overdue ? "font-medium text-destructive" : "text-muted-foreground"}>
      Due {formatDateOnly(assignment.due_date)}
      {overdue ? ", overdue" : ""}
    </span>
  )
}

function MarkSubmittedButton({ assignmentId }: { assignmentId: string }) {
  const { pending, onSubmit } = useFormAction(updateAssignmentStatus)

  return (
    <form onSubmit={onSubmit}>
      <input type="hidden" name="assignmentId" value={assignmentId} />
      <input type="hidden" name="status" value="submitted" />
      <Button type="submit" size="sm" disabled={pending}>
        {pending ? (
          <Spinner size="sm" />
        ) : (
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
        )}
        Mark submitted
      </Button>
    </form>
  )
}

export function ParentAssignmentsView({ assignments }: { assignments: Assignment[] }) {
  const groups = useMemo(() => {
    const byStudent = new Map<string, { name: string; items: Assignment[] }>()
    for (const assignment of assignments) {
      const group = byStudent.get(assignment.student_id) ?? {
        name: studentName(assignment),
        items: [],
      }
      group.items.push(assignment)
      byStudent.set(assignment.student_id, group)
    }
    return [...byStudent.values()].sort((a, b) => a.name.localeCompare(b.name))
  }, [assignments])

  if (!assignments.length) {
    return (
      <EmptyState
        icon={<ClipboardList aria-hidden />}
        title="No assignments yet"
        description="Homework from your students' tutors will show up here."
      />
    )
  }

  return (
    <div className="space-y-6">
      {groups.map((group, groupIndex) => (
        <section
          key={group.name + groupIndex}
          className="animate-fade-up space-y-3"
          style={{ "--stagger-index": groupIndex } as React.CSSProperties}
        >
          <h2 className="text-lg font-semibold">{group.name}</h2>
          <div className="grid gap-3 md:grid-cols-2">
            {group.items.map((assignment) => (
              <div
                key={assignment.id}
                className="flex h-full flex-col rounded-xl border bg-card p-4 text-sm shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="font-medium text-foreground">{assignment.title}</p>
                  <StatusBadge status={assignment.status} />
                </div>
                <p className="mt-1">
                  <DueDate assignment={assignment} />
                </p>
                {assignment.description ? (
                  <p className="mt-2 whitespace-pre-line text-muted-foreground">
                    {assignment.description}
                  </p>
                ) : null}
                {assignment.status === "assigned" ? (
                  <div className="mt-3 border-t pt-3">
                    <MarkSubmittedButton assignmentId={assignment.id} />
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}

export function AssignmentStatusSelect({ assignment }: { assignment: Assignment }) {
  const [pending, startTransition] = useTransition()

  function handleChange(status: string) {
    if (status === assignment.status) return
    startTransition(async () => {
      await runAction(updateAssignmentStatus, { assignmentId: assignment.id, status })
    })
  }

  return (
    <Select value={assignment.status} onValueChange={handleChange} disabled={pending}>
      <SelectTrigger className="h-9 w-[140px]" aria-label={`Status of ${assignment.title}`}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {ASSIGNMENT_STATUSES.map((status) => (
          <SelectItem key={status} value={status}>
            {STATUS_LABELS[status]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

function buildTutorColumns(): ColumnDef<Assignment>[] {
  return [
    {
      id: "student",
      header: "Student",
      accessorFn: studentName,
      cell: ({ row }) => (
        <span className="font-medium text-foreground">{studentName(row.original)}</span>
      ),
    },
    {
      id: "title",
      header: "Title",
      accessorFn: (row) => row.title,
      cell: ({ row }) => (
        <div className="max-w-xs break-words md:min-w-40">
          <p>{row.original.title}</p>
          {row.original.description ? (
            <p className="line-clamp-2 text-xs text-muted-foreground">
              {row.original.description}
            </p>
          ) : null}
        </div>
      ),
    },
    {
      id: "due",
      header: "Due",
      accessorFn: (row) => row.due_date ?? "",
      enableGlobalFilter: false,
      cell: ({ row }) => <DueDate assignment={row.original} />,
    },
    {
      id: "status",
      header: "Status",
      accessorFn: (row) => row.status,
      enableGlobalFilter: false,
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    },
    {
      id: "actions",
      header: "",
      enableSorting: false,
      enableGlobalFilter: false,
      cell: ({ row }) => (
        <div className="flex justify-end">
          <AssignmentStatusSelect assignment={row.original} />
        </div>
      ),
    },
  ]
}

export function TutorAssignmentsTable({
  assignments,
  students,
}: {
  assignments: Assignment[]
  students: Student[]
}) {
  const columns = buildTutorColumns()

  return (
    <DataTable
      columns={columns}
      data={assignments}
      searchPlaceholder="Search assignments"
      className="animate-fade-up"
      emptyState={
        <EmptyState
          icon={<ClipboardList aria-hidden />}
          title="No assignments yet"
          description="Create an assignment to give one of your students homework between lessons."
          action={
            students.length ? (
              <CreateAssignmentDialog
                students={students}
                trigger={<Button>New assignment</Button>}
              />
            ) : undefined
          }
        />
      }
    />
  )
}
