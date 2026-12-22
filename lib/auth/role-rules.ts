import type { UserRole } from "@/types/database"
import { CHAPTER_OFFICER_ROLES, ORG_ADMIN_ROLES, type AppRole } from "@/types/enums"

/**
 * Who may do what, worked out from the roles someone actively holds.
 * lib/auth/permissions.ts applies these rules to the signed-in member.
 *
 * Where a rule takes a chapter: an id asks about that chapter, null asks about
 * organization-wide records, and leaving it out asks "for any chapter at all?".
 */
export type HeldRole = Pick<UserRole, "role" | "chapter_id">

type Chapter = string | null | undefined

const holds = (roles: HeldRole[], wanted: readonly AppRole[], chapterId?: Chapter) =>
  roles.some(
    (held) =>
      wanted.includes(held.role) &&
      (chapterId === undefined || held.chapter_id === chapterId)
  )

const onBoard = (roles: HeldRole[]) => holds(roles, ["board_of_director"])
export const isAdmin = (roles: HeldRole[]) => holds(roles, ORG_ADMIN_ROLES)

/** The chapters someone runs as an officer or president. */
export function ledChapterIds(roles: HeldRole[]): string[] {
  const ids = roles
    .filter((held) => CHAPTER_OFFICER_ROLES.includes(held.role))
    .flatMap((held) => held.chapter_id ?? [])
  return [...new Set(ids)]
}

export const runsChapter = (roles: HeldRole[], chapterId?: Chapter) =>
  isAdmin(roles) || (chapterId !== null && holds(roles, CHAPTER_OFFICER_ROLES, chapterId))

/**
 * Presidents oversee their own chapter, program administrators every chapter,
 * and the board also whatever belongs to no chapter.
 */
const oversees = (roles: HeldRole[], chapterId?: Chapter) =>
  onBoard(roles) ||
  (chapterId !== null &&
    (holds(roles, ["program_administrator"]) ||
      holds(roles, ["chapter_president"], chapterId)))

export const isParentAccount = (roles: HeldRole[]) => holds(roles, ["student_parent"])
export const isTutorAccount = (roles: HeldRole[]) => holds(roles, ["tutor"])
export const canAccessPortalFeatures = (roles: HeldRole[]) => roles.length > 0

export const canReviewApplicants = runsChapter
export const canApproveVolunteerHours = oversees
export const canAuditMessages = oversees

export const canViewDonations = onBoard
export const canManageDonations = onBoard
export const canManageChapters = onBoard
export const canViewAuditLogs = isAdmin
export const canWriteAuditLogs = isAdmin

/** Organization-wide hours are open to anyone whose role has no chapter. */
export const canLogVolunteerHours = (roles: HeldRole[], chapterId?: Chapter) =>
  chapterId === null
    ? roles.some((held) => held.chapter_id === null)
    : isAdmin(roles) || holds(roles, ["tutor", "volunteer"], chapterId)

export const tutorsInChapter = (roles: HeldRole[], chapterId: string) =>
  holds(roles, ["tutor"], chapterId)

export const canManageLessons = (roles: HeldRole[], chapterId?: string) =>
  runsChapter(roles, chapterId) || holds(roles, ["tutor"], chapterId)

/** An event without a chapter is organization-wide. */
export const canManageEvents = (roles: HeldRole[], chapterId?: Chapter) =>
  chapterId
    ? runsChapter(roles, chapterId)
    : isAdmin(roles) || holds(roles, ["corporate_officer"])

/** For showing event tools at all; each event is still checked on its own. */
export const canManageAnyEvents = (roles: HeldRole[]) =>
  canManageEvents(roles) || runsChapter(roles)

/** For showing the roles page at all; see canAssignRole for each role. */
export const canAssignRoles = (roles: HeldRole[]) => runsChapter(roles)

/**
 * "chapter" means whoever runs that chapter, or an org admin. "admin" means the
 * board and program administrators.
 */
type Authority = "chapter" | "admin" | "board"

const ROLE_RULES: Record<
  AppRole,
  { belongsTo: "chapter" | "organization"; assign: Authority; remove: Authority }
> = {
  student_parent: { belongsTo: "chapter", assign: "chapter", remove: "chapter" },
  tutor: { belongsTo: "chapter", assign: "chapter", remove: "chapter" },
  // Volunteers apply through a chapter, whose officers may accept them, but
  // the role itself is organization-wide.
  volunteer: { belongsTo: "organization", assign: "chapter", remove: "chapter" },
  chapter_officer: { belongsTo: "chapter", assign: "chapter", remove: "board" },
  chapter_president: { belongsTo: "chapter", assign: "board", remove: "board" },
  corporate_officer: { belongsTo: "organization", assign: "board", remove: "board" },
  program_administrator: { belongsTo: "organization", assign: "admin", remove: "admin" },
  board_of_director: { belongsTo: "organization", assign: "board", remove: "board" },
}

function hasAuthority(roles: HeldRole[], needed: Authority, chapterId: string | null) {
  if (needed === "board") return onBoard(roles)
  if (needed === "admin") return isAdmin(roles)
  return runsChapter(roles, chapterId)
}

export const isChapterRole = (role: AppRole) => ROLE_RULES[role].belongsTo === "chapter"

/** Presidents and corporate officers are appointed by the board alone. */
export const isBoardAppointment = (role: AppRole) => ROLE_RULES[role].assign === "board"

export const canAssignRole = (roles: HeldRole[], role: AppRole, chapterId: string | null) =>
  hasAuthority(roles, ROLE_RULES[role].assign, chapterId)

export const canRemoveRole = (roles: HeldRole[], role: AppRole, chapterId: string | null) =>
  hasAuthority(roles, ROLE_RULES[role].remove, chapterId)
