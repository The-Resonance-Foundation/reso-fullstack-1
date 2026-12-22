"use client"

import { useMemo } from "react"
import type { ColumnDef } from "@tanstack/react-table"
import { Users } from "lucide-react"
import { removeUserRole } from "@/app/actions/admin"
import { ConfirmActionButton } from "@/components/forms/confirm-action-button"
import { StatusBadge } from "@/components/portal/status-badge"
import { Button } from "@/components/ui/button"
import { DataTable } from "@/components/ui/data-table"
import { EmptyState } from "@/components/ui/empty-state"
import type { ChapterMember } from "@/lib/data/members"

type MemberType = "tutor" | "volunteer"

function MemberRowActions({
  member,
  memberType,
}: {
  member: ChapterMember
  memberType: MemberType
}) {
  return (
    <div className="flex justify-end">
      <ConfirmActionButton
        trigger={
          <Button size="sm" variant="destructiveOutline">
            Remove
          </Button>
        }
        title={`Remove ${member.fullName} as a ${memberType}?`}
        description={
          memberType === "tutor"
            ? "This ends their student assignments and cancels their upcoming lessons in this chapter. Families get an email. They can still sign in and read their messages."
            : "They lose the volunteer role but can still sign in and see their hours and certificates."
        }
        confirmLabel="Remove"
        action={removeUserRole}
        fields={{ userRoleId: member.userRoleId }}
      />
    </div>
  )
}

export function ChapterMembersTable({
  members,
  memberType,
  canRemove = true,
}: {
  members: ChapterMember[]
  memberType: MemberType
  canRemove?: boolean
}) {
  const columns = useMemo<ColumnDef<ChapterMember>[]>(
    () => [
      {
        id: "member",
        accessorFn: (row) => `${row.fullName} ${row.email}`,
        header: "Member",
        cell: ({ row }) => (
          <div className="min-w-0">
            <p className="truncate font-medium text-foreground">{row.original.fullName}</p>
            <p className="truncate text-xs text-muted-foreground">
              {row.original.email || "No email on file"}
            </p>
          </div>
        ),
      },
      {
        id: "chapter",
        accessorFn: (row) => row.chapterName,
        header: "Chapter",
        cell: ({ row }) => row.original.chapterName,
      },
      {
        id: "status",
        accessorFn: (row) => row.status,
        header: "Status",
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
      {
        id: "actions",
        header: "",
        enableSorting: false,
        cell: ({ row }) =>
          canRemove ? <MemberRowActions member={row.original} memberType={memberType} /> : null,
      },
    ],
    [memberType, canRemove]
  )

  return (
    <DataTable
      columns={columns}
      data={members}
      searchPlaceholder={`Search ${memberType}s`}
      emptyState={
        <EmptyState
          icon={<Users aria-hidden />}
          title={`No ${memberType}s yet`}
          description={`${
            memberType === "tutor" ? "Tutors" : "Volunteers"
          } show up here once you accept them on the Applicants page.`}
        />
      }
    />
  )
}
