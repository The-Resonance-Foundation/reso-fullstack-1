import "server-only"

import { cache } from "react"
import { verifySession } from "@/lib/auth/session"
import { getProfilesById } from "@/lib/data/profiles"
import { createAdminClient } from "@/lib/supabase/admin"
import { getServerClientOrThrow } from "@/lib/supabase/server"
import type { LessonRequest, Student, TutorAvailability } from "@/types/database"

async function attachNames(requests: LessonRequest[]): Promise<LessonRequest[]> {
  const people = await getProfilesById(
    requests.flatMap((request) => [request.tutor_user_id, request.parent_user_id])
  )
  return requests.map((request) => ({
    ...request,
    tutor_name: people.get(request.tutor_user_id)?.full_name ?? "Tutor",
    parent_name: people.get(request.parent_user_id)?.full_name ?? "Parent",
  }))
}

async function getRequests(
  side: "parent_user_id" | "tutor_user_id"
): Promise<LessonRequest[]> {
  const user = await verifySession()
  const supabase = await getServerClientOrThrow()
  const { data, error } = await supabase
    .from("lesson_requests")
    .select("*, students(first_name, last_name)")
    .eq(side, user.id)
    .order("created_at", { ascending: false })
    .limit(100)
  if (error) {
    console.error("getRequests", side, error.message)
    return []
  }
  return attachNames(data as LessonRequest[])
}

/** Requests the signed-in parent sent. */
export const getLessonRequestsForParent = cache(() => getRequests("parent_user_id"))

/** Requests waiting for, or answered by, the signed-in tutor. */
export const getLessonRequestsForTutor = cache(() => getRequests("tutor_user_id"))

export type ParentRequestContext = {
  /** Active students who have a tutor. */
  students: (Pick<Student, "id" | "first_name" | "last_name" | "chapter_id"> & {
    tutors: { id: string; name: string; availability: TutorAvailability[] }[]
  })[]
}

/**
 * The tutors of the parent's students and when they are free. Assignments and
 * tutor roles need the admin client, so everything starts from the students
 * this parent owns.
 */
export const getParentRequestContext = cache(
  async (): Promise<ParentRequestContext> => {
    const user = await verifySession()
    const supabase = await getServerClientOrThrow()
    const { data: students, error } = await supabase
      .from("students")
      .select("id, first_name, last_name, chapter_id")
      .eq("parent_user_id", user.id)
      .eq("status", "active")
    if (error) console.error("getParentRequestContext students", error.message)
    if (!students?.length) return { students: [] }

    const assignments = await getActiveTutors(students)
    const tutorIds = assignments.map((assignment) => assignment.tutor_user_id)
    const [tutors, slots] = await Promise.all([getProfilesById(tutorIds), getSlots(tutorIds)])

    const withTutors = students.map((student) => ({
      ...student,
      tutors: assignments
        .filter((assignment) => assignment.student_id === student.id)
        .map(({ tutor_user_id: id }) => ({
          id,
          name: tutors.get(id)?.full_name ?? "Tutor",
          availability: slots.filter(
            (slot) => slot.tutor_user_id === id && slot.chapter_id === student.chapter_id
          ),
        })),
    }))
    return { students: withTutors.filter((student) => student.tutors.length > 0) }
  }
)

/** Who teaches these students, counting only people who still tutor in their chapter. */
async function getActiveTutors(students: Pick<Student, "id" | "chapter_id">[]) {
  const admin = createAdminClient()
  const [assignments, roles] = await Promise.all([
    admin
      .from("student_tutor_assignments")
      .select("student_id, tutor_user_id, chapter_id")
      .in("student_id", students.map((student) => student.id))
      .eq("status", "active")
      .not("tutor_user_id", "is", null),
    admin
      .from("user_roles")
      .select("user_id, chapter_id")
      .in("chapter_id", students.map((student) => student.chapter_id))
      .eq("role", "tutor")
      .eq("status", "active"),
  ])
  const error = assignments.error ?? roles.error
  if (error) {
    console.error("getActiveTutors", error.message)
    return []
  }

  const tutorIn = new Set(roles.data!.map((role) => `${role.user_id} ${role.chapter_id}`))
  return assignments.data!.filter((assignment) =>
    tutorIn.has(`${assignment.tutor_user_id} ${assignment.chapter_id}`)
  )
}

async function getSlots(tutorIds: string[]): Promise<TutorAvailability[]> {
  const { data, error } = await createAdminClient()
    .from("tutor_availability")
    .select("*")
    .in("tutor_user_id", tutorIds)
    .order("day_of_week")
    .order("start_time")
  if (error) console.error("getSlots", error.message)
  return data ?? []
}
