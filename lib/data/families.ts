import "server-only"

import { cache } from "react"
import { getUserRoles, verifySession } from "@/lib/auth/session"
import { getActiveChapters } from "@/lib/data/chapters"
import { fetchAll } from "@/lib/data/fetch-all"
import { getProfilesById } from "@/lib/data/profiles"
import { getScopedChapterIds, inScope } from "@/lib/data/scope"
import { createAdminClient } from "@/lib/supabase/admin"
import { getServerClientOrThrow } from "@/lib/supabase/server"
import type { Chapter, Student } from "@/types/database"

/** Leaves out financial aid, which only exports for leaders need. */
export const STUDENT_COLUMNS =
  "id, parent_user_id, chapter_id, first_name, last_name, instrument, skill_level, status, reviewed_by, reviewed_at, created_at, chapters(name, slug)"

export const getStudentsForParent = cache(async (): Promise<Student[]> => {
  const user = await verifySession()
  const supabase = await getServerClientOrThrow()
  const { data, error } = await supabase
    .from("students")
    .select(STUDENT_COLUMNS)
    .eq("parent_user_id", user.id)
    .order("created_at", { ascending: false })
    .overrideTypes<Student[], { merge: false }>()

  if (error) console.error("getStudentsForParent", error.message)
  return data ?? []
})

type FamilyStudent = Pick<
  Student,
  | "id"
  | "parent_user_id"
  | "chapter_id"
  | "first_name"
  | "last_name"
  | "instrument"
  | "skill_level"
  | "status"
  | "chapters"
>

export type FamilyForReviewer = {
  parentUserId: string
  parentName: string
  parentEmail: string
  students: FamilyStudent[]
}

const isWaiting = ({ students }: FamilyForReviewer) =>
  students.some((student) => student.status === "pending")

/**
 * Every parent in the viewer's chapters, including those with no students yet.
 * Families waiting for a decision come first.
 */
export const getFamiliesForReviewer = cache(async (): Promise<FamilyForReviewer[]> => {
  const chapterIds = await getScopedChapterIds()
  const admin = createAdminClient()

  const parentsQuery = admin
    .from("user_roles")
    .select("user_id")
    .match({ role: "student_parent", status: "active" })
    .order("id")
  const studentsQuery = admin
    .from("students")
    .select(
      "id, parent_user_id, chapter_id, first_name, last_name, instrument, skill_level, status, chapters(name, slug)"
    )
    .order("created_at", { ascending: false })
    .order("id")
  const [parents, students] = await Promise.all([
    fetchAll<{ user_id: string }>("getFamilies parents", inScope(parentsQuery, chapterIds)),
    fetchAll<FamilyStudent>("getFamilies students", inScope(studentsQuery, chapterIds)),
  ])

  const studentsByParent = Map.groupBy(students, (student) => student.parent_user_id)
  const parentIds = new Set([
    ...parents.map((parent) => parent.user_id),
    ...studentsByParent.keys(),
  ])
  const profiles = await getProfilesById([...parentIds])

  return [...parentIds]
    .map((id) => ({
      parentUserId: id,
      parentName: profiles.get(id)?.full_name ?? "Parent",
      parentEmail: profiles.get(id)?.email ?? "",
      students: studentsByParent.get(id) ?? [],
    }))
    .sort(
      (a, b) =>
        Number(isWaiting(b)) - Number(isWaiting(a)) || a.parentName.localeCompare(b.parentName)
    )
})

/** Active chapters where the signed-in member is a parent. */
export const getParentChapterOptions = cache(async (): Promise<Chapter[]> => {
  const [roles, chapters] = await Promise.all([getUserRoles(), getActiveChapters()])
  const parentIn = roles
    .filter((held) => held.role === "student_parent")
    .map((held) => held.chapter_id)
  return chapters.filter((chapter) => parentIn.includes(chapter.id))
})
