import "server-only"

import { cache } from "react"
import { getActiveRoleNames } from "@/lib/auth/session"
import { fetchAll } from "@/lib/data/fetch-all"
import { getProfilesById } from "@/lib/data/profiles"
import { getScopedChapterIds, inScope } from "@/lib/data/scope"
import { createAdminClient } from "@/lib/supabase/admin"
import type { Applicant, Chapter, Profile, UserRole } from "@/types/database"
import { APPLICANT_TYPES, isBoard, type AppRole } from "@/types/enums"

/**
 * People lists for reviewers. These read through the admin client because RLS
 * hides other people's roles, so every query is limited with inScope.
 */

type RoleRow = Omit<UserRole, "chapters"> & { chapters: Pick<Chapter, "name"> | null }

/** Newest first. Leave the role out for all of them. */
async function getRoleRows(chapterIds: string[] | null, role?: AppRole): Promise<RoleRow[]> {
  let query = createAdminClient()
    .from("user_roles")
    .select("id, user_id, chapter_id, role, status, created_at, chapters(name)")
    .order("created_at", { ascending: false })
    .order("id")
  if (role) query = query.eq("role", role)
  return fetchAll<RoleRow>("getRoleRows", inScope(query, chapterIds))
}

export type ChapterMember = {
  userRoleId: string
  chapterName: string
  fullName: string
  email: string
  status: UserRole["status"]
}

async function toChapterMembers(rows: RoleRow[]): Promise<ChapterMember[]> {
  const profiles = await getProfilesById(rows.map((row) => row.user_id))

  return rows.map((row) => ({
    userRoleId: row.id,
    chapterName: row.chapters?.name ?? "Organization",
    fullName: profiles.get(row.user_id)?.full_name ?? "Member",
    email: profiles.get(row.user_id)?.email ?? "",
    status: row.status,
  }))
}

export const getTutorsForReviewer = cache(async () =>
  toChapterMembers(await getRoleRows(await getScopedChapterIds(), "tutor"))
)

/**
 * The volunteer role belongs to no chapter, so chapter leaders see the people
 * their own chapter accepted.
 */
export const getVolunteersForReviewer = cache(async () => {
  const [chapterIds, volunteers] = await Promise.all([
    getScopedChapterIds(),
    getRoleRows(null, "volunteer"),
  ])
  if (!chapterIds) return toChapterMembers(volunteers)

  const accepted = await getApplicantIds(chapterIds, { type: "volunteer", stage: "active" })
  return toChapterMembers(volunteers.filter((row) => accepted.includes(row.user_id)))
})

export type RoleAssignmentRow = RoleRow & {
  profiles: Pick<Profile, "full_name"> | null
  email?: string
}

export const getRoleAssignments = cache(async (): Promise<RoleAssignmentRow[]> => {
  const rows = await getRoleRows(await getScopedChapterIds())
  const profiles = await getProfilesById(rows.map((row) => row.user_id))

  return rows.map((row) => {
    const profile = profiles.get(row.user_id)
    return {
      ...row,
      profiles: profile ? { full_name: profile.full_name } : null,
      email: profile?.email ?? undefined,
    }
  })
})

export type PortalMember = {
  userId: string
  fullName: string
  email: string
  currentRoles: AppRole[]
  /** What a new member wrote when they signed up. Board only. */
  note: string | null
  /** Personal address that also receives their portal emails. Board only. */
  notificationEmail: string | null
}

/**
 * People the viewer can give a role to. The board sees every account, so it can
 * give new sign-ups their first role. Others see whoever holds a role or has
 * applied in the chapters they oversee.
 */
export const getPortalMembers = cache(async (): Promise<PortalMember[]> => {
  const [chapterIds, viewerRoles] = await Promise.all([
    getScopedChapterIds(),
    getActiveRoleNames(),
  ])
  const activeRoles = createAdminClient()
    .from("user_roles")
    .select("user_id, role")
    .eq("status", "active")
    .order("id")
  const roleRows = await fetchAll<Pick<UserRole, "user_id" | "role">>(
    "getPortalMembers",
    inScope(activeRoles, chapterIds)
  )
  const rolesByUser = new Map<string, Set<AppRole>>()
  for (const { user_id, role } of roleRows) {
    rolesByUser.set(user_id, (rolesByUser.get(user_id) ?? new Set()).add(role))
  }

  const people = isBoard(viewerRoles)
    ? await getEveryProfile()
    : await getPeople([...rolesByUser.keys(), ...(await getApplicantIds(chapterIds))])

  return people
    .map((person) => ({
      userId: person.id,
      fullName: person.full_name || person.email || "Member",
      email: person.email ?? "",
      currentRoles: [...(rolesByUser.get(person.id) ?? [])],
      note: person.onboarding_note ?? null,
      notificationEmail: person.notification_email ?? null,
    }))
    .sort((a, b) => a.fullName.localeCompare(b.fullName))
})

type Person = Pick<Profile, "id" | "full_name" | "email"> &
  Partial<Pick<Profile, "onboarding_note" | "notification_email">>

async function getPeople(ids: string[]): Promise<Person[]> {
  return [...(await getProfilesById(ids)).values()]
}

async function getEveryProfile(): Promise<Person[]> {
  const query = createAdminClient()
    .from("profiles")
    .select("id, full_name, email, onboarding_note, notification_email")
    .order("id")
  return fetchAll<Person>("getEveryProfile", query)
}

async function getApplicantIds(
  chapterIds: string[] | null,
  only: Partial<Pick<Applicant, "type" | "stage">> = {}
): Promise<string[]> {
  const query = createAdminClient()
    .from("applicants")
    .select("converted_user_id")
    .in("type", APPLICANT_TYPES)
    .match(only)
    .not("converted_user_id", "is", null)
    .order("id")
  const rows = await fetchAll<{ converted_user_id: string }>(
    "getApplicantIds",
    inScope(query, chapterIds)
  )
  return rows.map((row) => row.converted_user_id)
}
