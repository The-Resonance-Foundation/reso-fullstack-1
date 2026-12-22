import "server-only"

import { ledChapterIds } from "@/lib/auth/role-rules"
import { getUserRoles, verifySession } from "@/lib/auth/session"
import { isOrgAdmin } from "@/types/enums"

/** The chapters the signed-in member runs, or null when they oversee them all. */
export async function getScopedChapterIds(): Promise<string[] | null> {
  await verifySession()
  const roles = await getUserRoles()
  return isOrgAdmin(roles.map((held) => held.role)) ? null : ledChapterIds(roles)
}

/** Limits a query to those chapters. An empty list matches no rows. */
export function inScope<Query extends { in(column: string, values: string[]): unknown }>(
  query: Query,
  chapterIds: string[] | null
): Query {
  return chapterIds ? (query.in("chapter_id", chapterIds) as Query) : query
}
