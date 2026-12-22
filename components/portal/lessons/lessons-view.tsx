import { CalendarClock, ClipboardList } from "lucide-react"
import { LessonCard, type LessonPerspective } from "@/components/portal/lessons/lesson-card"
import { partitionLessons } from "@/components/portal/lessons/partition-lessons"
import { EmptyState } from "@/components/ui/empty-state"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { LessonWithTutor } from "@/types/database"

function LessonGrid({
  lessons,
  perspective,
}: {
  lessons: LessonWithTutor[]
  perspective: LessonPerspective
}) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {lessons.map((lesson, index) => (
        <div
          key={lesson.id}
          className="animate-fade-up"
          style={{ "--stagger-index": index } as React.CSSProperties}
        >
          <LessonCard lesson={lesson} perspective={perspective} />
        </div>
      ))}
    </div>
  )
}

export function LessonsView({
  lessons,
  perspective,
  emptyState,
}: {
  lessons: LessonWithTutor[]
  perspective: LessonPerspective
  /** Shown in place of the tabs when there are no lessons at all. */
  emptyState: React.ReactNode
}) {
  if (!lessons.length) return emptyState

  const { upcoming, past } = partitionLessons(lessons)

  return (
    <Tabs defaultValue="upcoming" className="animate-fade-up">
      <TabsList>
        <TabsTrigger value="upcoming">Upcoming ({upcoming.length})</TabsTrigger>
        <TabsTrigger value="past">Past ({past.length})</TabsTrigger>
      </TabsList>

      <TabsContent value="upcoming">
        {upcoming.length ? (
          <LessonGrid lessons={upcoming} perspective={perspective} />
        ) : (
          <EmptyState
            icon={<CalendarClock aria-hidden />}
            title="No upcoming lessons"
            description="Lessons show up here as soon as they are scheduled."
          />
        )}
      </TabsContent>

      <TabsContent value="past">
        {past.length ? (
          <LessonGrid lessons={past} perspective={perspective} />
        ) : (
          <EmptyState icon={<ClipboardList aria-hidden />} title="No past lessons yet" />
        )}
      </TabsContent>
    </Tabs>
  )
}
