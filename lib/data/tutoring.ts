import "server-only"

import { cache } from "react"
import { verifySession } from "@/lib/auth/session"
import { STUDENT_COLUMNS } from "@/lib/data/families"
import { fetchAll } from "@/lib/data/fetch-all"
import { getProfilesById } from "@/lib/data/profiles"
import { getScopedChapterIds, inScope } from "@/lib/data/scope"
import { createAdminClient } from "@/lib/supabase/admin"
import { getServerClientOrThrow } from "@/lib/supabase/server"
import type { Chapter, Student, StudentTutorAssignment, UserRole } from "@/types/database"

export const getAssignedStudentsForTutor = cache(async (): Promise<Student[]> => {
  const user = await verifySession()
  const supabase = await getServerClientOrThrow()

  const { data: assignments } = await supabase
    .from("student_tutor_assignments")
    .select("student_id")
    .match({ tutor_user_id: user.id, status: "active" })
  if (!assignments?.length) return []

  const { data, error } = await supabase
    .from("students")
    .select(STUDENT_COLUMNS)
    .in("id", assignments.map((assignment) => assignment.student_id))
    .eq("status", "active")
    .order("last_name")
    .overrideTypes<Student[], { merge: false }>()

  if (error) console.error("getAssignedStudentsForTutor", error.message)
  return data ?? []
})

export async function getAssignedStudentForTutor(studentId: string): Promise<Student | null> {
  const students = await getAssignedStudentsForTutor()
  return students.find((student) => student.id === studentId) ?? null
}

export const getTutorAssignmentsForReviewer = cache(
  async (): Promise<StudentTutorAssignment[]> => {
    const chapterIds = await getScopedChapterIds()
    const query = createAdminClient()
      .from("student_tutor_assignments")
      .select("*, students(first_name, last_name, instrument), chapters(name)")
      .eq("status", "active")
      .order("created_at", { ascending: false })
      .order("id")
    const rows = await fetchAll<StudentTutorAssignment>(
      "getTutorAssignmentsForReviewer",
      inScope(query, chapterIds)
    )
    const tutors = await getProfilesById(rows.map((row) => row.tutor_user_id))

    return rows.map((row) => ({
      ...row,
      profiles: { full_name: tutors.get(row.tutor_user_id ?? "")?.full_name ?? "Tutor" },
    }))
  }
)

type TutorRow = Pick<UserRole, "user_id" | "chapter_id"> & {
  chapters: Pick<Chapter, "name"> | null
}

export const getTutorsForAssignment = cache(async () => {
  const chapterIds = await getScopedChapterIds()
  const query = createAdminClient()
    .from("user_roles")
    .select("user_id, chapter_id, chapters(name)")
    .match({ role: "tutor", status: "active" })
    .order("id")
  const rows = await fetchAll<TutorRow>("getTutorsForAssignment", inScope(query, chapterIds))
  const tutors = await getProfilesById(rows.map((row) => row.user_id))

  return rows.map((row) => ({
    ...row,
    profiles: { full_name: tutors.get(row.user_id)?.full_name ?? "Tutor" },
  }))
})

export const getActiveStudentsForReviewer = cache(async (): Promise<Student[]> => {
  const chapterIds = await getScopedChapterIds()
  const query = createAdminClient()
    .from("students")
    .select(STUDENT_COLUMNS)
    .eq("status", "active")
    .order("last_name")
    .order("id")
  return fetchAll<Student>("getActiveStudentsForReviewer", inScope(query, chapterIds))
})
