import { getDashboardContext } from "@/lib/auth/permissions"
import {
  getNotificationsForUser,
  getUnreadNotificationCount,
} from "@/lib/data/notifications"
import { getNavBadges } from "@/lib/data/nav-badges"
import { PortalHeader } from "@/components/portal/portal-header"
import { PortalSidebar, type RoleChip } from "@/components/portal/portal-sidebar"
import type { PortalNavFlags } from "@/components/portal/portal-nav"
import { ROLE_LABELS } from "@/types/roles"

export default async function PortalLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const {
    profile,
    roles,
    canReview,
    isParent,
    isTutor,
    canLogVolunteerHours,
    canApproveVolunteerHours,
    canAuditMessages,
    canViewDonations,
    canViewAuditLogs,
    canManageChapters,
    canAssignRoles,
    hasPortalRole,
    user,
  } = await getDashboardContext()

  const displayName = profile?.full_name ?? "Member"
  const email = user.email ?? ""

  const flags: PortalNavFlags = {
    isGuest: !hasPortalRole,
    isParent,
    isTutor,
    hasPortalRole,
    canLogVolunteerHours,
    canApproveHours: canApproveVolunteerHours,
    canReview,
    canManageChapters,
    canAssignRoles,
    canAuditMessages,
    canViewDonations,
    canViewAuditLogs,
  }

  const roleChips: RoleChip[] = roles.map((role) => ({
    id: role.id,
    label: ROLE_LABELS[role.role],
    chapter: role.chapters?.name ?? null,
  }))

  const [notifications, unreadCount, badges] = hasPortalRole
    ? await Promise.all([
        getNotificationsForUser(),
        getUnreadNotificationCount(),
        getNavBadges(),
      ])
    : [[], 0, {}]

  return (
    <div className="flex h-dvh overflow-hidden bg-background text-foreground">
      <a
        href="#main"
        className="sr-only z-50 rounded-full bg-gold px-5 py-3 font-semibold text-navy-deep focus:not-sr-only focus:absolute focus:left-4 focus:top-3"
      >
        Skip to content
      </a>
      <PortalSidebar flags={flags} roleChips={roleChips} badges={badges} />
      <div className="flex min-w-0 flex-1 flex-col">
        <PortalHeader
          displayName={displayName}
          email={email}
          flags={flags}
          roleChips={roleChips}
          badges={badges}
          notifications={notifications}
          unreadCount={unreadCount}
        />
        <main id="main" tabIndex={-1} className="min-h-0 flex-1 overflow-y-auto px-4 py-6 outline-none md:px-8 md:py-8">
          <div className="mx-auto max-w-[1240px]">{children}</div>
        </main>
      </div>
    </div>
  )
}
