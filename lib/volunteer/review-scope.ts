import type { UserRole } from "@/types/database"

/** Which hours someone reviews: all of them, any chapter's, or listed chapters'. */
type ReviewScope = "everything" | "chapters" | string[]

export function hourReviewScope(roles: Pick<UserRole, "role" | "chapter_id">[]): ReviewScope {
  const holds = (role: UserRole["role"]) => roles.some((r) => r.role === role)
  if (holds("board_of_director")) return "everything"
  if (holds("program_administrator")) return "chapters"
  return roles.flatMap((r) =>
    r.role === "chapter_president" && r.chapter_id ? [r.chapter_id] : []
  )
}

type ChapterFilters = {
  in(column: string, values: string[]): unknown
  not(column: string, operator: string, value: null): unknown
}

/** Limits a query on hours or certificates to what the reviewer may see. */
export function withinReviewScope<Query extends object>(query: Query, scope: ReviewScope): Query {
  if (scope === "everything") return query
  const filters = query as unknown as ChapterFilters
  return (
    scope === "chapters"
      ? filters.not("chapter_id", "is", null)
      : filters.in("chapter_id", scope)
  ) as Query
}
