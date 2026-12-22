import type { Metadata } from "next"
import { redirect } from "next/navigation"
import {
  ParentAssignmentsView,
  TutorAssignmentsTable,
} from "@/components/portal/assignments-panel"
import { CreateAssignmentDialog } from "@/components/portal/create-assignment-dialog"
import { PageHeader } from "@/components/portal/page-header"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { getAssignedStudentsForTutor } from "@/lib/data/tutoring"
import { getAssignmentsForUser } from "@/lib/data/assignments"
import { getStudentsForParent } from "@/lib/data/families"
import { getDashboardContext } from "@/lib/auth/permissions"

export const metadata: Metadata = {
  title: "Assignments",
  description: "Homework and practice assignments.",
}

export default async function AssignmentsPage() {
  const { user, isTutor, isParent } = await getDashboardContext()
  if (!isTutor && !isParent) redirect("/dashboard")

  const [assignments, myStudents, familyStudents] = await Promise.all([
    getAssignmentsForUser(),
    isTutor ? getAssignedStudentsForTutor() : [],
    isParent ? getStudentsForParent() : [],
  ])

  const familyIds = familyStudents.map((student) => student.id)
  const teaching = (
    <TutorAssignmentsTable
      assignments={assignments.filter((assignment) => assignment.tutor_user_id === user.id)}
      students={myStudents}
    />
  )
  const family = (
    <ParentAssignmentsView
      assignments={assignments.filter((assignment) => familyIds.includes(assignment.student_id))}
    />
  )

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        title="Assignments"
        description={
          isTutor
            ? "Homework you gave. Update each one as students hand it in and finish it."
            : "Homework from tutors. Mark it submitted when your student finishes."
        }
        actions={isTutor ? <CreateAssignmentDialog students={myStudents} /> : undefined}
      />

      {isTutor && isParent ? (
        <Tabs defaultValue="teaching" className="animate-fade-up">
          <TabsList>
            <TabsTrigger value="teaching">Teaching</TabsTrigger>
            <TabsTrigger value="family">My family</TabsTrigger>
          </TabsList>
          <TabsContent value="teaching">{teaching}</TabsContent>
          <TabsContent value="family">{family}</TabsContent>
        </Tabs>
      ) : isTutor ? (
        teaching
      ) : (
        family
      )}
    </div>
  )
}
