"use client"

import { useMemo } from "react"
import type { ColumnDef } from "@tanstack/react-table"
import { CheckCircle2, Inbox, ListChecks, XCircle } from "lucide-react"
import { DecidedActions, ReviewActions } from "@/components/portal/applicant-actions"
import { ApplicantDetailsDialog } from "@/components/portal/applicant-details-dialog"
import { StatusBadge } from "@/components/portal/status-badge"
import { Badge } from "@/components/ui/badge"
import { DataTable } from "@/components/ui/data-table"
import { EmptyState } from "@/components/ui/empty-state"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { roleForApplicant } from "@/lib/auth/applicant-roles"
import { canAssignRole, type HeldRole } from "@/lib/auth/role-rules"
import { formatDate } from "@/lib/format/date"
import type { Applicant } from "@/types/database"
import { ROLE_LABELS } from "@/types/roles"

const needsReview = (applicant: Applicant) =>
  applicant.stage === "interested" || applicant.stage === "applied"
const isRejected = (applicant: Applicant) => applicant.stage === "rejected"

type Viewer = { id: string; roles: HeldRole[] }

/** Why the viewer can't decide this application, or null when they can. */
function whoDecides(applicant: Applicant, viewer: Viewer) {
  if (applicant.converted_user_id === viewer.id) return "This is yours"
  const role = roleForApplicant(applicant)
  if (role && canAssignRole(viewer.roles, role, applicant.chapter_id)) return null
  return "Board decides"
}

function RowActions({ applicant, viewer }: { applicant: Applicant; viewer: Viewer }) {
  const undecided = needsReview(applicant)
  const someoneElse = whoDecides(applicant, viewer)
  const Actions = undecided ? ReviewActions : DecidedActions

  return (
    <div className="flex items-center justify-end gap-2">
      <ApplicantDetailsDialog applicant={applicant} />
      {someoneElse === null ? <Actions applicant={applicant} /> : null}
      {someoneElse && undecided ? (
        <span className="text-xs text-muted-foreground">{someoneElse}</span>
      ) : null}
    </div>
  )
}

function buildColumns(viewer: Viewer): ColumnDef<Applicant>[] {
  return [
    {
      id: "name",
      accessorFn: (row) => `${row.full_name} ${row.email}`,
      header: "Name",
      cell: ({ row }) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-foreground">{row.original.full_name}</p>
          <p className="truncate text-xs text-muted-foreground">{row.original.email}</p>
        </div>
      ),
    },
    {
      accessorKey: "type",
      header: "Type",
      cell: ({ row }) => (
        <div className="space-y-1">
          <Badge variant="outline" className="capitalize">
            {row.original.type}
          </Badge>
          {row.original.type === "officer" && row.original.requested_role ? (
            <p className="text-xs text-muted-foreground">
              {ROLE_LABELS[row.original.requested_role]}
            </p>
          ) : null}
        </div>
      ),
    },
    {
      id: "chapter",
      accessorFn: (row) => row.chapters?.name ?? "Whole organization",
      header: "Chapter",
    },
    {
      accessorKey: "stage",
      header: "Stage",
      cell: ({ row }) => <StatusBadge status={row.original.stage} />,
    },
    {
      accessorKey: "created_at",
      header: "Applied",
      cell: ({ row }) => formatDate(row.original.created_at),
    },
    {
      id: "actions",
      header: "",
      enableSorting: false,
      cell: ({ row }) => <RowActions applicant={row.original} viewer={viewer} />,
    },
  ]
}

export function ApplicantPipeline({
  applicants,
  viewer,
}: {
  applicants: Applicant[]
  viewer: Viewer
}) {
  const columns = useMemo(() => buildColumns(viewer), [viewer])

  const tabs = [
    {
      value: "needs-review",
      label: "Needs review",
      rows: applicants.filter(needsReview),
      icon: <Inbox aria-hidden />,
      emptyTitle: "Nothing to review",
      emptyText: "New tutor, officer, and volunteer applications will show up here.",
    },
    {
      value: "active",
      label: "Accepted",
      rows: applicants.filter((a) => !needsReview(a) && !isRejected(a)),
      icon: <CheckCircle2 aria-hidden />,
      emptyTitle: "No one accepted yet",
      emptyText: "People you accept will show up here.",
    },
    {
      value: "rejected",
      label: "Rejected",
      rows: applicants.filter(isRejected),
      icon: <XCircle aria-hidden />,
      emptyTitle: "No rejected applications",
      emptyText: "Applications you reject will be listed here for your records.",
    },
    {
      value: "all",
      label: "All",
      rows: applicants,
      icon: <ListChecks aria-hidden />,
      emptyTitle: "No applications yet",
      emptyText: "Tutor, officer, and volunteer applications will show up here.",
    },
  ]

  return (
    <Tabs defaultValue="needs-review" className="space-y-4">
      <TabsList>
        {tabs.map((tab) => (
          <TabsTrigger key={tab.value} value={tab.value}>
            {tab.label} ({tab.rows.length})
          </TabsTrigger>
        ))}
      </TabsList>
      {tabs.map((tab) => (
        <TabsContent key={tab.value} value={tab.value}>
          <DataTable
            columns={columns}
            data={tab.rows}
            searchPlaceholder="Search applicants"
            emptyState={
              <EmptyState icon={tab.icon} title={tab.emptyTitle} description={tab.emptyText} />
            }
          />
        </TabsContent>
      ))}
    </Tabs>
  )
}
