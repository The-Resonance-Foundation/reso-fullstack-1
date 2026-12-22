import { ClipboardList, FolderOpen, Timer } from "lucide-react"
import { AddResourceDialog } from "@/components/portal/add-resource-dialog"
import { AssignmentStatusSelect, DueDate } from "@/components/portal/assignments-panel"
import { LessonsView } from "@/components/portal/lessons/lessons-view"
import { ScheduleLessonDialog } from "@/components/portal/lessons/schedule-lesson-dialog"
import {
  OpenResourceButton,
  ResourceTypeBadge,
} from "@/components/portal/resources-panel"
import { CreateAssignmentDialog } from "@/components/portal/create-assignment-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { EmptyState } from "@/components/ui/empty-state"
import { formatDateOnly } from "@/lib/format/date"
import type {
  Assignment,
  LessonWithTutor,
  PracticeLog,
  Resource,
  Student,
} from "@/types/database"

function StudentAssignmentsList({ assignments }: { assignments: Assignment[] }) {
  if (!assignments.length) {
    return (
      <p className="text-sm text-muted-foreground">
        No assignments yet. Create one to give this student homework between lessons.
      </p>
    )
  }

  return (
    <ul className="space-y-3">
      {assignments.map((assignment) => (
        <li
          key={assignment.id}
          className="flex flex-wrap items-start justify-between gap-2 rounded-lg border p-4 text-sm"
        >
          <div className="min-w-0">
            <p className="font-medium text-foreground">{assignment.title}</p>
            <p>
              <DueDate assignment={assignment} />
            </p>
            {assignment.description ? (
              <p className="mt-1 whitespace-pre-line text-muted-foreground">
                {assignment.description}
              </p>
            ) : null}
          </div>
          <AssignmentStatusSelect assignment={assignment} />
        </li>
      ))}
    </ul>
  )
}

function StudentResourcesList({ resources }: { resources: Resource[] }) {
  if (!resources.length) {
    return (
      <p className="text-sm text-muted-foreground">
        No resources shared with this student yet.
      </p>
    )
  }

  return (
    <ul className="space-y-2.5">
      {resources.map((resource) => (
        <li key={resource.id} className="space-y-2 rounded-lg border p-3 text-sm">
          <div className="flex items-start justify-between gap-2">
            <p className="min-w-0 break-words font-medium text-foreground">{resource.title}</p>
            <ResourceTypeBadge resource={resource} />
          </div>
          {resource.description ? (
            <p className="text-muted-foreground">{resource.description}</p>
          ) : null}
          <OpenResourceButton resource={resource} />
        </li>
      ))}
    </ul>
  )
}

function StudentPracticeSummary({ logs }: { logs: PracticeLog[] }) {
  if (!logs.length) {
    return (
      <p className="text-sm text-muted-foreground">
        No practice logged by the family yet.
      </p>
    )
  }

  const totalMinutes = logs.reduce((sum, log) => sum + log.minutes, 0)

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        <span className="font-semibold text-foreground">{totalMinutes} min</span> across
        the last {logs.length} session{logs.length === 1 ? "" : "s"}
      </p>
      <ul className="space-y-2">
        {logs.map((log) => (
          <li
            key={log.id}
            className="flex items-start justify-between gap-2 rounded-lg border p-3 text-sm"
          >
            <div className="min-w-0">
              <p className="font-medium text-foreground">
                {formatDateOnly(log.practiced_on)}
              </p>
              {log.notes ? (
                <p className="text-muted-foreground">{log.notes}</p>
              ) : null}
            </div>
            <Badge variant="secondary" className="shrink-0">
              {log.minutes} min
            </Badge>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function TutorStudentHub({
  student,
  lessons,
  assignments,
  resources,
  practiceLogs,
}: {
  student: Student
  lessons: LessonWithTutor[]
  assignments: Assignment[]
  resources: Resource[]
  practiceLogs: PracticeLog[]
}) {
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <Card className="animate-fade-up">
          <CardHeader className="gap-3 space-y-0 pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1.5">
              <CardTitle className="text-lg">Lessons</CardTitle>
              <CardDescription>
                Log each lesson once it is over.
              </CardDescription>
            </div>
            <ScheduleLessonDialog
              students={[student]}
              trigger={
                <Button size="sm" variant="outline">
                  Schedule lesson
                </Button>
              }
            />
          </CardHeader>
          <CardContent>
            <LessonsView
              lessons={lessons}
              perspective="tutor"
              emptyState={
                <EmptyState
                  icon={<ClipboardList aria-hidden />}
                  title="No lessons with this student yet"
                  description="Schedule the first lesson to get started."
                  action={
                    <ScheduleLessonDialog
                      students={[student]}
                      trigger={<Button>Schedule lesson</Button>}
                    />
                  }
                />
              }
            />
          </CardContent>
        </Card>

        <Card className="animate-fade-up">
          <CardHeader className="gap-3 space-y-0 pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1.5">
              <CardTitle className="text-lg">Assignments</CardTitle>
              <CardDescription>
                Homework for {student.first_name}. The family sees changes right away.
              </CardDescription>
            </div>
            <CreateAssignmentDialog
              students={[student]}
              trigger={
                <Button size="sm" variant="outline">
                  New assignment
                </Button>
              }
            />
          </CardHeader>
          <CardContent>
            <StudentAssignmentsList assignments={assignments} />
          </CardContent>
        </Card>
      </div>

      <div className="space-y-6">
        <Card className="animate-fade-up">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Timer className="h-4 w-4 text-primary" aria-hidden />
              Practice
            </CardTitle>
            <CardDescription>
              What the family has logged at home.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <StudentPracticeSummary logs={practiceLogs} />
          </CardContent>
        </Card>

        <Card className="animate-fade-up">
          <CardHeader className="flex-row items-center justify-between space-y-0 pb-4">
            <CardTitle className="flex items-center gap-2 text-lg">
              <FolderOpen className="h-4 w-4 text-primary" aria-hidden />
              Resources
            </CardTitle>
            <AddResourceDialog
              onlyFor={student}
              trigger={
                <Button size="sm" variant="outline">
                  Add
                </Button>
              }
            />
          </CardHeader>
          <CardContent>
            <StudentResourcesList resources={resources} />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
