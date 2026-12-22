import type { Lesson } from "@/types/database"
import { hasPassed } from "@/lib/format/date"

const startOf = (lesson: Lesson) => new Date(lesson.scheduled_start).getTime()

export function isUpcomingLesson(lesson: Lesson) {
  return lesson.status === "scheduled" && !hasPassed(lesson.scheduled_end)
}

/** Upcoming lessons soonest first, past lessons newest first. */
export function partitionLessons<T extends Lesson>(lessons: T[]) {
  return {
    upcoming: lessons.filter(isUpcomingLesson).toSorted((a, b) => startOf(a) - startOf(b)),
    past: lessons
      .filter((lesson) => !isUpcomingLesson(lesson))
      .toSorted((a, b) => startOf(b) - startOf(a)),
  }
}
