import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import { CalendarClock } from "lucide-react"
import { ExportCsvButton } from "@/components/portal/export-csv-button"
import {
  ParentLessonRequestsSection,
  TutorLessonRequestQueue,
} from "@/components/portal/lesson-requests-panel"
import { LessonsView } from "@/components/portal/lessons/lessons-view"
import { ScheduleLessonDialog } from "@/components/portal/lessons/schedule-lesson-dialog"
import { PageHeader } from "@/components/portal/page-header"
import { Button } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { getDashboardContext } from "@/lib/auth/permissions"
import { getStudentsForParent } from "@/lib/data/families"
import {
  getLessonRequestsForParent,
  getLessonRequestsForTutor,
  getParentRequestContext,
} from "@/lib/data/lesson-requests"
import { getLessonsForUser } from "@/lib/data/lessons"
import { getAssignedStudentsForTutor } from "@/lib/data/tutoring"
import { routes } from "@/lib/routes"
import type { LessonWithTutor } from "@/types/database"

export const metadata: Metadata = {
  title: "Lessons",
  description: "View and manage music lessons.",
}

async function TeachingLessons({ lessons }: { lessons: LessonWithTutor[] }) {
  const [requests, students] = await Promise.all([
    getLessonRequestsForTutor(),
    getAssignedStudentsForTutor(),
  ])

  return (
    <div className="space-y-6">
      <TutorLessonRequestQueue requests={requests} />
      <LessonsView
        lessons={lessons}
        perspective="tutor"
        emptyState={
          <EmptyState
            icon={<CalendarClock aria-hidden />}
            title="No lessons yet"
            description={
              students.length
                ? "Schedule your first lesson with one of your students."
                : "A chapter officer needs to assign you a student first."
            }
            action={students.length ? <ScheduleLessonDialog students={students} /> : undefined}
          />
        }
      />
    </div>
  )
}

async function FamilyLessons({ lessons }: { lessons: LessonWithTutor[] }) {
  const [students, requests, context] = await Promise.all([
    getStudentsForParent(),
    getLessonRequestsForParent(),
    getParentRequestContext(),
  ])

  if (!students.length) {
    return (
      <EmptyState
        icon={<CalendarClock aria-hidden />}
        title="Add a student first"
        description="Add your child to your account, then lessons can be scheduled."
        action={
          <Button asChild variant="outline" size="sm">
            <Link href={routes.portal.students}>Go to My Students</Link>
          </Button>
        }
      />
    )
  }

  const studentIds = students.map((student) => student.id)
  return (
    <div className="space-y-6">
      <ParentLessonRequestsSection requests={requests} context={context} />
      <LessonsView
        lessons={lessons.filter((lesson) => studentIds.includes(lesson.student_id))}
        perspective="parent"
        emptyState={
          <EmptyState
            icon={<CalendarClock aria-hidden />}
            title="No lessons yet"
            description="Lessons show up here once your tutor schedules them."
          />
        }
      />
    </div>
  )
}

function ChapterLessons({ lessons }: { lessons: LessonWithTutor[] }) {
  return (
    <LessonsView
      lessons={lessons}
      perspective="officer"
      emptyState={
        <EmptyState
          icon={<CalendarClock aria-hidden />}
          title="No lessons yet"
          description="Every lesson in your chapter will show up here."
        />
      }
    />
  )
}

export default async function LessonsPage() {
  const { user, isTutor, isParent, canReview } = await getDashboardContext()
  if (!isTutor && !isParent && !canReview) redirect("/dashboard")

  const lessons = await getLessonsForUser()

  // People can teach, have children here, and run a chapter all at once.
  const views = [
    isTutor && {
      label: "Teaching",
      content: (
        <TeachingLessons lessons={lessons.filter((lesson) => lesson.tutor_user_id === user.id)} />
      ),
    },
    isParent && { label: "My family", content: <FamilyLessons lessons={lessons} /> },
    canReview && { label: "Whole chapter", content: <ChapterLessons lessons={lessons} /> },
  ].filter((view) => view !== false)

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        title="Lessons"
        description="Times, places, and notes for every lesson."
        actions={
          <div className="flex items-center gap-2">
            {isTutor || canReview ? <ExportCsvButton dataset="lessons" /> : null}
            {isTutor ? <ScheduleLessonDialog students={await getAssignedStudentsForTutor()} /> : null}
          </div>
        }
      />

      {views.length === 1 ? (
        views[0].content
      ) : (
        <Tabs defaultValue={views[0].label}>
          <TabsList>
            {views.map((view) => (
              <TabsTrigger key={view.label} value={view.label}>
                {view.label}
              </TabsTrigger>
            ))}
          </TabsList>
          {views.map((view) => (
            <TabsContent key={view.label} value={view.label} className="pt-2">
              {view.content}
            </TabsContent>
          ))}
        </Tabs>
      )}
    </div>
  )
}
