import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { partitionLessons } from "@/components/portal/lessons/partition-lessons"
import {
  AssignedStudentsList,
  type AssignedStudentCard,
} from "@/components/portal/tutor-students-panel"
import { PageHeader } from "@/components/portal/page-header"
import { isTutorAccount } from "@/lib/auth/permissions"
import { getAssignedStudentsForTutor } from "@/lib/data/tutoring"
import { getLessonsForUser } from "@/lib/data/lessons"

export const metadata: Metadata = {
  title: "My students",
  description: "Students assigned to you for tutoring.",
}

function buildStudentCards(
  students: Awaited<ReturnType<typeof getAssignedStudentsForTutor>>,
  lessons: Awaited<ReturnType<typeof getLessonsForUser>>
): AssignedStudentCard[] {
  return students.map((student) => {
    const { upcoming } = partitionLessons(
      lessons.filter((lesson) => lesson.student_id === student.id)
    )
    return {
      student,
      upcomingCount: upcoming.length,
      nextLessonAt: upcoming[0]?.scheduled_start ?? null,
    }
  })
}

export default async function TutorStudentsPage() {
  const isTutor = await isTutorAccount()
  if (!isTutor) redirect("/dashboard")

  const [students, lessons] = await Promise.all([
    getAssignedStudentsForTutor(),
    getLessonsForUser(),
  ])

  const items = buildStudentCards(students, lessons)

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        title="My students"
        description="Open a student to schedule lessons, give homework, share resources, and see their practice."
      />

      <AssignedStudentsList items={items} />
    </div>
  )
}
