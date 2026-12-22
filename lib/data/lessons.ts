import "server-only"

import { cache } from "react"
import { verifySession } from "@/lib/auth/session"
import { getProfilesById } from "@/lib/data/profiles"
import { getServerClientOrThrow } from "@/lib/supabase/server"
import type { Lesson, TutorAvailability, LessonWithTutor } from "@/types/database"

const LESSON_COLUMNS =
  "*, students(first_name, last_name, instrument), chapters(name, slug), lesson_logs(*)"

async function attachTutorNames(lessons: Lesson[]): Promise<LessonWithTutor[]> {
  const tutors = await getProfilesById(lessons.map((lesson) => lesson.tutor_user_id))
  return lessons.map((lesson) => ({
    ...lesson,
    tutor: lesson.tutor_user_id
      ? { full_name: tutors.get(lesson.tutor_user_id)?.full_name ?? "Your tutor" }
      : null,
  }))
}

export type DateWindow = { from?: string; to?: string }

const DEFAULT_LESSON_WINDOW_MS = 90 * 24 * 60 * 60 * 1000

/**
 * Lessons the member may see, earliest first. The newest are fetched first so
 * that a long history never pushes out the upcoming ones.
 */
export const getLessonsForUser = cache(
  async (window?: DateWindow): Promise<LessonWithTutor[]> => {
    await verifySession()
    const supabase = await getServerClientOrThrow()

    const from = window?.from ?? new Date(Date.now() - DEFAULT_LESSON_WINDOW_MS).toISOString()

    let query = supabase
      .from("lessons")
      .select(LESSON_COLUMNS)
      .gte("scheduled_start", from)
      .order("scheduled_start", { ascending: false })
      .limit(500)

    if (window?.to) {
      query = query.lte("scheduled_start", window.to)
    }

    const { data, error } = await query

    if (error) {
      console.error("getLessonsForUser", error.message)
      return []
    }

    return attachTutorNames((data as Lesson[]).reverse())
  }
)

export const getLessonsForStudent = cache(
  async (studentId: string): Promise<LessonWithTutor[]> => {
    await verifySession()
    const supabase = await getServerClientOrThrow()

    const { data, error } = await supabase
      .from("lessons")
      .select(LESSON_COLUMNS)
      .eq("student_id", studentId)
      .order("scheduled_start", { ascending: false })
      .limit(200)

    if (error) {
      console.error("getLessonsForStudent", error.message)
      return []
    }

    return attachTutorNames((data as Lesson[]).reverse())
  }
)

export const getTutorAvailability = cache(
  async (tutorUserId?: string): Promise<TutorAvailability[]> => {
    const user = await verifySession()
    const supabase = await getServerClientOrThrow()
    const targetId = tutorUserId ?? user.id

    const { data, error } = await supabase
      .from("tutor_availability")
      .select("*, chapters(name, slug)")
      .eq("tutor_user_id", targetId)
      .order("day_of_week")
      .order("start_time")

    if (error) {
      console.error("getTutorAvailability", error.message)
      return []
    }

    return (data ?? []) as TutorAvailability[]
  }
)
