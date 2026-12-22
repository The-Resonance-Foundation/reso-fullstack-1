import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { PageHeader } from "@/components/portal/page-header"
import { AssignRoleDialog } from "@/components/portal/role-assignment-form"
import { RoleAssignmentsTabs } from "@/components/portal/role-assignments-table"
import { canAssignRoles } from "@/lib/auth/permissions"
import { getUserRoles } from "@/lib/auth/session"
import { getManagedChapters } from "@/lib/data/chapters"
import { getPortalMembers, getRoleAssignments } from "@/lib/data/members"

export const metadata: Metadata = {
  title: "Roles",
  description: "Assign and remove portal roles.",
}

export default async function AdminRolesPage() {
  const allowed = await canAssignRoles()
  if (!allowed) redirect("/dashboard")

  const [assignments, chapters, members, viewerRoles] = await Promise.all([
    getRoleAssignments(),
    getManagedChapters(),
    getPortalMembers(),
    getUserRoles(),
  ])

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title="Roles"
        description="Give people a role, or take one away. A role decides what someone can see and do here."
        actions={
          <AssignRoleDialog chapters={chapters} members={members} viewerRoles={viewerRoles} />
        }
      />

      <RoleAssignmentsTabs
        assignments={assignments}
        chapters={chapters}
        members={members}
        viewerRoles={viewerRoles}
      />
    </div>
  )
}
