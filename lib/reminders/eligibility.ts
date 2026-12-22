import { ORG_ADMIN_ROLES, type AppRole } from "@/types/enums"

export type HeldRole = { role: AppRole; chapter_id: string | null }

/**
 * Whether someone with these active roles can still attend an event: any
 * member for an organization-wide event, and for a chapter event that
 * chapter's members and the people who run every chapter.
 */
export function canStillAttend(roles: HeldRole[], eventChapterId: string | null) {
  if (eventChapterId === null) return roles.length > 0
  return roles.some(
    (r) => r.chapter_id === eventChapterId || ORG_ADMIN_ROLES.includes(r.role)
  )
}
