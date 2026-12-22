import "server-only"

import { fetchAll } from "@/lib/data/fetch-all"
import type { ActiveRole, Child, Tutoring } from "@/lib/messaging/contacts"
import { createAdminClient } from "@/lib/supabase/admin"
import type { AppRole } from "@/types/enums"

/** Ids travel in the URL, so long lists go in several requests. */
const IDS_PER_REQUEST = 150

type RoleRow = {
  user_id: string
  role: AppRole
  chapter_id: string | null
  chapters: { name: string } | null
}

type AssignmentRow = {
  tutor_user_id: string
  chapter_id: string
  students: { id: string; first_name: string; parent_user_id: string; chapter_id: string }
}

const rolesQuery = () =>
  createAdminClient()
    .from("user_roles")
    .select("user_id, role, chapter_id, chapters(name)")
    .eq("status", "active")
    .order("id")

/** Active roles of these people, or of everyone. */
export async function loadRoles(userIds?: string[]): Promise<ActiveRole[]> {
  const batches: string[][] = []
  for (let i = 0; userIds && i < userIds.length; i += IDS_PER_REQUEST) {
    batches.push(userIds.slice(i, i + IDS_PER_REQUEST))
  }
  const rows = userIds
    ? (
        await Promise.all(
          batches.map((ids) =>
            fetchAll<RoleRow>("loadRoles", rolesQuery().in("user_id", ids))
          )
        )
      ).flat()
    : await fetchAll<RoleRow>("loadRoles", rolesQuery())

  return rows.map((row) => ({
    userId: row.user_id,
    role: row.role,
    chapterId: row.chapter_id,
    chapterName: row.chapters?.name ?? null,
  }))
}

/** Everyone who is or was on the board, so old board threads stay private. */
export async function loadBoardIds(): Promise<Set<string>> {
  const rows = await fetchAll<{ user_id: string }>(
    "loadBoardIds",
    createAdminClient()
      .from("user_roles")
      .select("user_id")
      .eq("role", "board_of_director")
      .order("id")
  )
  return new Set(rows.map((row) => row.user_id))
}

/** Active assignments where this member is the tutor or the parent. */
export async function loadTutoring(userId: string): Promise<Tutoring[]> {
  const assignments = () =>
    createAdminClient()
      .from("student_tutor_assignments")
      .select(
        "tutor_user_id, chapter_id, students!inner(id, first_name, parent_user_id, chapter_id)"
      )
      .eq("status", "active")
      .order("id")

  const [asTutor, asParent] = await Promise.all([
    fetchAll<AssignmentRow>("loadTutoring", assignments().eq("tutor_user_id", userId)),
    fetchAll<AssignmentRow>("loadTutoring", assignments().eq("students.parent_user_id", userId)),
  ])
  return [...asTutor, ...asParent]
    .filter((row) => row.chapter_id === row.students.chapter_id)
    .map((row) => ({
      studentId: row.students.id,
      studentName: row.students.first_name,
      parentId: row.students.parent_user_id,
      tutorId: row.tutor_user_id,
      chapterId: row.chapter_id,
    }))
}

/** Active students in these chapters, or in all of them (null). */
export async function loadChildren(chapterIds: string[] | null): Promise<Child[]> {
  if (chapterIds?.length === 0) return []
  let query = createAdminClient()
    .from("students")
    .select("parent_user_id, first_name")
    .eq("status", "active")
    .order("id")
  if (chapterIds) query = query.in("chapter_id", chapterIds)

  const rows = await fetchAll<{ parent_user_id: string; first_name: string }>(
    "loadChildren",
    query
  )
  return rows.map((row) => ({ parentId: row.parent_user_id, name: row.first_name }))
}
