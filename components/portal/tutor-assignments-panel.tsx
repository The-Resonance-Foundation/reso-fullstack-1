"use client"

import { useMemo, useState } from "react"
import type { ColumnDef } from "@tanstack/react-table"
import { Plus, UserCog } from "lucide-react"
import {
  assignTutorToStudent,
  removeTutorAssignment,
} from "@/app/actions/tutor-assignments"
import { FormDialog } from "@/components/forms/form-dialog"
import { ConfirmActionButton } from "@/components/forms/confirm-action-button"
import { FormFieldError } from "@/components/forms/form-field-error"
import { useFormAction } from "@/components/forms/use-form-action"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { TimeAgo } from "@/components/time-ago"
import { Button } from "@/components/ui/button"
import { DataTable } from "@/components/ui/data-table"
import { EmptyState } from "@/components/ui/empty-state"
import { PeoplePicker, type PickerPerson } from "@/components/ui/people-picker"
import { initials } from "@/lib/utils"
import type { Student, StudentTutorAssignment } from "@/types/database"

type TutorOption = {
  user_id: string
  chapter_id: string | null
  profiles: { full_name: string } | null
  chapters: { name: string } | null
}

/** By chapter, students still waiting for a tutor first. */
function studentPeople(
  students: Student[],
  assignments: StudentTutorAssignment[]
): PickerPerson[] {
  const tutorOf = new Map(
    assignments.map((row) => [row.student_id, row.profiles?.full_name ?? "a tutor"])
  )
  return students
    .toSorted((a, b) => Number(tutorOf.has(a.id)) - Number(tutorOf.has(b.id)))
    .map((student) => {
      const tutor = tutorOf.get(student.id)
      return {
        id: student.id,
        name: `${student.first_name} ${student.last_name}`,
        detail: [student.instrument, tutor ? `taught by ${tutor}` : "no tutor yet"]
          .filter(Boolean)
          .join(", "),
        group: student.chapters?.name ?? "No chapter",
      }
    })
    .toSorted((a, b) => a.group.localeCompare(b.group))
}

function tutorPeople(
  tutors: TutorOption[],
  assignments: StudentTutorAssignment[]
): PickerPerson[] {
  return tutors
    .map((tutor) => {
      const count = assignments.filter((row) => row.tutor_user_id === tutor.user_id).length
      return {
        id: tutor.user_id,
        name: tutor.profiles?.full_name ?? "Tutor",
        detail: count
          ? `Teaches ${count} ${count === 1 ? "student" : "students"}`
          : "No students yet",
        group: tutor.chapters?.name ?? "No chapter",
      }
    })
    .toSorted((a, b) => a.name.localeCompare(b.name))
}

type AssignTutorProps = {
  students: Student[]
  tutors: TutorOption[]
  /** The current matches, so people can see who still needs one. */
  assignments: StudentTutorAssignment[]
}

function TutorAssignmentForm({
  students,
  tutors,
  assignments,
  onSuccess,
}: AssignTutorProps & { onSuccess: () => void }) {
  const [studentId, setStudentId] = useState("")
  const [tutorUserId, setTutorUserId] = useState("")
  const { state, pending, onSubmit } = useFormAction(assignTutorToStudent, { onSuccess })

  const student = students.find((s) => s.id === studentId)
  const chapterTutors = tutors.filter((t) => t.chapter_id === student?.chapter_id)

  if (!students.length) {
    return <p className="text-sm text-muted-foreground">There are no active students yet.</p>
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="space-y-2">
        <PeoplePicker
          label="Student"
          name="studentId"
          placeholder="Search students"
          people={studentPeople(students, assignments)}
          value={studentId}
          onChange={(id) => {
            setStudentId(id)
            setTutorUserId("")
          }}
        />
        <FormFieldError errors={state?.errors?.studentId} />
      </div>

      {student && chapterTutors.length ? (
        <div className="space-y-2">
          <PeoplePicker
            label="Tutor"
            name="tutorUserId"
            placeholder="Search tutors"
            people={tutorPeople(chapterTutors, assignments)}
            value={tutorUserId}
            onChange={setTutorUserId}
          />
          <FormFieldError errors={state?.errors?.tutorUserId} />
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          {student
            ? "This student's chapter has no active tutors yet. Accept a tutor on the Applicants page first."
            : "Pick a student to see the tutors in their chapter."}
        </p>
      )}

      <Button
        type="submit"
        disabled={pending || !studentId || !tutorUserId}
        className="w-full sm:w-auto"
      >
        {pending ? "Assigning..." : "Assign tutor"}
      </Button>
    </form>
  )
}

export function AssignTutorDialog(props: AssignTutorProps) {
  const [open, setOpen] = useState(false)

  return (
    <FormDialog
      open={open}
      onOpenChange={setOpen}
      trigger={
        <Button size="sm">
          <Plus aria-hidden />
          Assign tutor
        </Button>
      }
      title="Assign tutor"
      description="A student has one tutor at a time, so a new tutor replaces the old one. Everyone involved gets an email."
    >
      <TutorAssignmentForm {...props} onSuccess={() => setOpen(false)} />
    </FormDialog>
  )
}

function EndAssignmentButton({ assignmentId }: { assignmentId: string }) {
  return (
    <ConfirmActionButton
      trigger={
        <Button type="button" size="sm" variant="outline">
          End assignment
        </Button>
      }
      title="End this tutor assignment?"
      description="The tutor will no longer see this student's lessons or be able to schedule new ones. The tutor and the family get an email."
      confirmLabel="End assignment"
      action={removeTutorAssignment}
      fields={{ id: assignmentId }}
    />
  )
}

export function TutorAssignmentsList({
  assignments,
}: {
  assignments: StudentTutorAssignment[]
}) {
  const columns = useMemo<ColumnDef<StudentTutorAssignment>[]>(
    () => [
      {
        id: "student",
        header: "Student",
        accessorFn: (row) =>
          `${row.students?.first_name ?? ""} ${row.students?.last_name ?? ""}`.trim(),
        cell: ({ row }) => {
          const name =
            `${row.original.students?.first_name ?? ""} ${row.original.students?.last_name ?? ""}`.trim() ||
            "Student"
          return (
            <div className="flex items-center gap-2">
              <Avatar className="h-7 w-7">
                <AvatarFallback className="text-xs">{initials(name)}</AvatarFallback>
              </Avatar>
              <span className="font-medium">{name}</span>
            </div>
          )
        },
      },
      {
        id: "tutor",
        header: "Tutor",
        accessorFn: (row) => row.profiles?.full_name ?? "Tutor",
      },
      {
        id: "chapter",
        header: "Chapter",
        accessorFn: (row) => row.chapters?.name ?? "No chapter",
      },
      {
        id: "since",
        header: "Since",
        accessorFn: (row) => row.created_at,
        cell: ({ row }) => (
          <span className="text-muted-foreground"><TimeAgo at={row.original.created_at} /></span>
        ),
      },
      {
        id: "actions",
        header: "",
        cell: ({ row }) => <EndAssignmentButton assignmentId={row.original.id} />,
      },
    ],
    []
  )

  return (
    <DataTable
      columns={columns}
      data={assignments}
      searchPlaceholder="Search assignments"
      emptyState={
        <EmptyState
          icon={<UserCog aria-hidden />}
          title="No tutor assignments yet"
          description="Assign a tutor to a student to get started."
        />
      }
    />
  )
}
