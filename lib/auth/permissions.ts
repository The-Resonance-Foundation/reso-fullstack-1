import "server-only"

import * as rules from "@/lib/auth/role-rules"
import { getProfile, getUserRoles, verifySession } from "@/lib/auth/session"

/** Asks a rule from role-rules.ts about the signed-in member. */
const forMe =
  <Args extends unknown[]>(rule: (roles: rules.HeldRole[], ...args: Args) => boolean) =>
  async (...args: Args) =>
    rule(await getUserRoles(), ...args)

export const isParentAccount = forMe(rules.isParentAccount)
export const isTutorAccount = forMe(rules.isTutorAccount)
export const canAccessPortalFeatures = forMe(rules.canAccessPortalFeatures)

export const canReviewApplicants = forMe(rules.canReviewApplicants)
export const runsChapter = forMe(rules.runsChapter)
export const tutorsInChapter = forMe(rules.tutorsInChapter)
export const canManageLessons = forMe(rules.canManageLessons)
export const canManageEvents = forMe(rules.canManageEvents)
export const canManageAnyEvents = forMe(rules.canManageAnyEvents)
export const canManageChapters = forMe(rules.canManageChapters)

export const canLogVolunteerHours = forMe(rules.canLogVolunteerHours)
export const canApproveVolunteerHours = forMe(rules.canApproveVolunteerHours)
export const canAuditMessages = forMe(rules.canAuditMessages)

export const canViewDonations = forMe(rules.canViewDonations)
export const canManageDonations = forMe(rules.canManageDonations)
export const canViewAuditLogs = forMe(rules.canViewAuditLogs)
export const canWriteAuditLogs = forMe(rules.canWriteAuditLogs)

export const canAssignRoles = forMe(rules.canAssignRoles)
export const canAssignRole = forMe(rules.canAssignRole)
export const canRemoveRole = forMe(rules.canRemoveRole)

/** Everything the portal shell and dashboard need to know about the member. */
export async function getDashboardContext() {
  const user = await verifySession()
  const [profile, roles] = await Promise.all([getProfile(), getUserRoles()])
  const roleNames = roles.map((held) => held.role)

  return {
    user,
    profile,
    roles,
    roleNames,
    hasPortalRole: rules.canAccessPortalFeatures(roles),
    isParent: rules.isParentAccount(roles),
    isTutor: rules.isTutorAccount(roles),
    isVolunteer: roleNames.includes("volunteer"),
    canReview: rules.canReviewApplicants(roles),
    canLogVolunteerHours: rules.canLogVolunteerHours(roles),
    canApproveVolunteerHours: rules.canApproveVolunteerHours(roles),
    canAuditMessages: rules.canAuditMessages(roles),
    canViewDonations: rules.canViewDonations(roles),
    canViewAuditLogs: rules.canViewAuditLogs(roles),
    canManageChapters: rules.canManageChapters(roles),
    canAssignRoles: rules.canAssignRoles(roles),
  }
}
