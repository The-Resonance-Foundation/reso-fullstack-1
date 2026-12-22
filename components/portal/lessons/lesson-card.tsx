import { MapPin, Video } from "lucide-react"
import { LessonActions } from "@/components/portal/lessons/lesson-actions"
import { isUpcomingLesson } from "@/components/portal/lessons/partition-lessons"
import { StatusBadge } from "@/components/portal/status-badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { formatTimeRange } from "@/lib/format/date"
import type { LessonLog, LessonWithTutor } from "@/types/database"

export type LessonPerspective = "parent" | "tutor" | "officer"

function LessonSummary({ log }: { log: LessonLog }) {
  const rows = [
    ["Attendance", log.attendance],
    ["Topics", log.topics_covered],
    ["Notes", log.tutor_notes],
  ]
  return (
    <div className="surface-inset space-y-1 p-3">
      <p className="font-medium text-foreground">Lesson summary</p>
      {rows.map(([label, value]) =>
        value ? (
          <p key={label} className="whitespace-pre-line text-muted-foreground">
            {label}: <span className="text-foreground">{value}</span>
          </p>
        ) : null
      )}
    </div>
  )
}

export function LessonCard({
  lesson,
  perspective,
}: {
  lesson: LessonWithTutor
  perspective: LessonPerspective
}) {
  const log = Array.isArray(lesson.lesson_logs) ? lesson.lesson_logs[0] : lesson.lesson_logs
  const upcoming = isUpcomingLesson(lesson)
  const isTutorView = perspective === "tutor"
  const subtitle = isTutorView
    ? lesson.students?.instrument
    : lesson.tutor
      ? `with ${lesson.tutor.full_name}`
      : "No tutor yet"

  return (
    <Card className="flex h-full flex-col">
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <CardTitle className="truncate text-base">
              {lesson.students?.first_name} {lesson.students?.last_name}
            </CardTitle>
            {subtitle ? (
              <p className="mt-0.5 truncate text-sm text-muted-foreground">{subtitle}</p>
            ) : null}
          </div>
          <StatusBadge status={lesson.status} />
        </div>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-3 text-sm">
        <p className="font-medium text-foreground">
          {formatTimeRange(lesson.scheduled_start, lesson.scheduled_end)}
        </p>

        {perspective === "officer" && lesson.chapters?.name ? (
          <p className="text-muted-foreground">{lesson.chapters.name} chapter</p>
        ) : null}

        {lesson.location ? (
          <p className="flex items-center gap-1.5 text-muted-foreground">
            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden />
            {lesson.location}
          </p>
        ) : null}

        {upcoming && lesson.meeting_link ? (
          <Button asChild size="sm" variant="outline" className="w-fit">
            <a href={lesson.meeting_link} target="_blank" rel="noreferrer">
              <Video className="h-3.5 w-3.5" aria-hidden />
              Join online lesson
            </a>
          </Button>
        ) : null}

        {log ? <LessonSummary log={log} /> : null}
        {!log && upcoming && perspective === "parent" ? (
          <p className="text-muted-foreground">Your tutor will add notes after the lesson.</p>
        ) : null}

        {isTutorView && lesson.status === "scheduled" ? <LessonActions lesson={lesson} /> : null}
      </CardContent>
    </Card>
  )
}
