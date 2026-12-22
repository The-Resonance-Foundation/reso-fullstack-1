import Link from "next/link"
import { partitionLessons } from "@/components/portal/lessons/partition-lessons"
import { formatTimeRange } from "@/lib/format/date"
import { routes } from "@/lib/routes"
import type { LessonWithTutor } from "@/types/database"

export function UpcomingLessonsSummary({ lessons }: { lessons: LessonWithTutor[] }) {
  const next = partitionLessons(lessons).upcoming.slice(0, 3)

  return (
    <div className="space-y-3 text-sm">
      {next.length ? (
        <ul className="space-y-2.5">
          {next.map((lesson) => (
            <li key={lesson.id} className="rounded-lg border border-border p-3">
              <p className="font-medium text-foreground">
                {lesson.students?.first_name} {lesson.students?.last_name}
              </p>
              <p className="text-muted-foreground">
                {formatTimeRange(lesson.scheduled_start, lesson.scheduled_end)}
              </p>
              {lesson.tutor ? (
                <p className="text-muted-foreground">with {lesson.tutor.full_name}</p>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground">No upcoming lessons.</p>
      )}
      <Link href={routes.portal.lessons} className="font-medium text-primary hover:underline">
        View all lessons
      </Link>
    </div>
  )
}
