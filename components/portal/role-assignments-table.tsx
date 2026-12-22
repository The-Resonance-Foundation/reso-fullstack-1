"use client"

import { ShieldCheck, Trash2, Users } from "lucide-react"
import type { ColumnDef } from "@tanstack/react-table"
import { removeUserRole } from "@/app/actions/admin"
import { ConfirmActionButton } from "@/components/forms/confirm-action-button"
import { AssignRoleDialog, noRoleLabel } from "@/components/portal/role-assignment-form"
import { StatusBadge } from "@/components/portal/status-badge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { DataTable } from "@/components/ui/data-table"
import { EmptyState } from "@/components/ui/empty-state"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { canRemoveRole, type HeldRole } from "@/lib/auth/role-rules"
import { formatDate } from "@/lib/format/date"
import type { PortalMember, RoleAssignmentRow } from "@/lib/data/members"
import type { Chapter } from "@/types/database"
import { ROLE_LABELS } from "@/types/roles"

function RemoveRoleAction({ assignment }: { assignment: RoleAssignmentRow }) {
  const memberName = assignment.profiles?.full_name ?? "This member"
  const scope = assignment.chapters?.name ?? "the organization"

  return (
    <ConfirmActionButton
      trigger={
        <Button size="sm" variant="destructiveOutline">
          <Trash2 className="h-3.5 w-3.5" aria-hidden />
          Remove
        </Button>
      }
      title="Remove this role?"
      description={`${memberName} loses the ${ROLE_LABELS[assignment.role]} role for ${scope}.${
        assignment.role === "tutor"
          ? " Their student assignments end, their upcoming lessons are cancelled, and families get an email."
          : ""
      } They can still sign in.`}
      confirmLabel="Remove"
      action={removeUserRole}
      fields={{ userRoleId: assignment.id }}
    />
  )
}

function buildAssignmentColumns(viewerRoles: HeldRole[]): ColumnDef<RoleAssignmentRow>[] {
  return [
    {
      id: "member",
      header: "Member",
      accessorFn: (row) => `${row.profiles?.full_name ?? ""} ${row.email ?? ""}`,
      cell: ({ row }) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-foreground">
            {row.original.profiles?.full_name ?? "Member"}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {row.original.email ?? "No email"}
          </p>
        </div>
      ),
    },
    {
      id: "role",
      header: "Role",
      accessorFn: (row) => ROLE_LABELS[row.role],
      enableGlobalFilter: false,
      cell: ({ row }) => (
        <Badge variant="secondary">{ROLE_LABELS[row.original.role]}</Badge>
      ),
    },
    {
      id: "chapter",
      header: "Chapter",
      accessorFn: (row) => row.chapters?.name ?? "Organization",
      enableGlobalFilter: false,
    },
    {
      id: "status",
      header: "Status",
      accessorFn: (row) => row.status,
      enableGlobalFilter: false,
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    },
    {
      id: "createdAt",
      header: "Assigned",
      accessorFn: (row) => row.created_at,
      enableGlobalFilter: false,
      cell: ({ row }) => formatDate(row.original.created_at),
    },
    {
      id: "actions",
      header: "",
      enableSorting: false,
      enableGlobalFilter: false,
      cell: ({ row }) =>
        canRemoveRole(viewerRoles, row.original.role, row.original.chapter_id) ? (
          <div className="flex justify-end">
            <RemoveRoleAction assignment={row.original} />
          </div>
        ) : null,
    },
  ]
}

function buildMemberColumns(viewerRoles: HeldRole[]): ColumnDef<PortalMember>[] {
  return [
    {
      id: "member",
      header: "Member",
      accessorFn: (row) =>
        `${row.fullName} ${row.email} ${row.notificationEmail ?? ""} ${row.note ?? ""}`,
      cell: ({ row }) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-foreground">{row.original.fullName}</p>
          <p className="truncate text-xs text-muted-foreground">
            {row.original.email || "No email"}
          </p>
          {row.original.notificationEmail ? (
            <p className="truncate text-xs text-muted-foreground">
              also emailed at {row.original.notificationEmail}
            </p>
          ) : null}
          {row.original.note ? (
            <p className="mt-1 max-w-md whitespace-normal text-xs italic text-primary">
              &ldquo;{row.original.note}&rdquo;
            </p>
          ) : null}
        </div>
      ),
    },
    {
      id: "roles",
      header: "Current roles",
      accessorFn: (row) => row.currentRoles.map((role) => ROLE_LABELS[role]).join(", "),
      enableSorting: false,
      enableGlobalFilter: false,
      cell: ({ row }) =>
        row.original.currentRoles.length ? (
          <div className="flex flex-wrap gap-1.5">
            {row.original.currentRoles.map((role) => (
              <Badge key={role} variant="secondary">
                {ROLE_LABELS[role]}
              </Badge>
            ))}
          </div>
        ) : (
          <Badge variant="outline">{noRoleLabel(viewerRoles)}</Badge>
        ),
    },
  ]
}

export function RoleAssignmentsTabs({
  assignments,
  chapters,
  members,
  viewerRoles,
}: {
  assignments: RoleAssignmentRow[]
  chapters: Chapter[]
  members: PortalMember[]
  viewerRoles: HeldRole[]
}) {
  const assignmentColumns = buildAssignmentColumns(viewerRoles)
  const memberColumns = buildMemberColumns(viewerRoles)

  return (
    <Tabs defaultValue="assignments" className="animate-fade-up">
      <TabsList>
        <TabsTrigger value="assignments">Roles</TabsTrigger>
        <TabsTrigger value="members">Members</TabsTrigger>
      </TabsList>

      <TabsContent value="assignments">
        <DataTable
          columns={assignmentColumns}
          data={assignments}
          searchPlaceholder="Search members"
          emptyState={
            <EmptyState
              icon={<ShieldCheck aria-hidden />}
              title="No roles given out yet"
              description="Give someone a role so they can use the portal."
              action={
                <AssignRoleDialog
                  chapters={chapters}
                  members={members}
                  viewerRoles={viewerRoles}
                  trigger={<Button>Assign role</Button>}
                />
              }
            />
          }
        />
      </TabsContent>

      <TabsContent value="members">
        <DataTable
          columns={memberColumns}
          data={members}
          searchPlaceholder="Search members"
          emptyState={
            <EmptyState
              icon={<Users aria-hidden />}
              title="No members yet"
              description="People show up here once they have a role."
            />
          }
        />
      </TabsContent>
    </Tabs>
  )
}
