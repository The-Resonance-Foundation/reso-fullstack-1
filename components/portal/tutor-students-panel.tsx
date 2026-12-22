import Link from "next/link"
import { ArrowRight, Music, Users } from "lucide-react"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { EmptyState } from "@/components/ui/empty-state"
import { formatDateTime } from "@/lib/format/date"
import { routes } from "@/lib/routes"
import { initials } from "@/lib/utils"
import type { Student } from "@/types/database"

export type AssignedStudentCard = {
  student: Student
  upcomingCount: number
  nextLessonAt: string | null
}

export function AssignedStudentsList({ items }: { items: AssignedStudentCard[] }) {
  if (!items.length) {
    return (
      <EmptyState
        icon={<Users aria-hidden />}
        title="No students assigned to you yet"
        description="A chapter officer connects tutors and students. Once they do, your students show up here."
      />
    )
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map(({ student, upcomingCount, nextLessonAt }, index) => (
        <Link
          key={student.id}
          href={routes.portal.tutorStudent(student.id)}
          className="animate-fade-up group flex flex-col rounded-xl border bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          style={{ "--stagger-index": index } as React.CSSProperties}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <Avatar>
                <AvatarFallback>
                  {initials(`${student.first_name} ${student.last_name}`)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="truncate font-medium text-foreground">
                  {student.first_name} {student.last_name}
                </p>
                {student.instrument ? (
                  <p className="flex items-center gap-1 truncate text-sm text-muted-foreground">
                    <Music className="h-3 w-3 shrink-0" aria-hidden />
                    {student.instrument}
                  </p>
                ) : null}
              </div>
            </div>
            {student.skill_level ? (
              <Badge variant="secondary" className="shrink-0 capitalize">
                {student.skill_level}
              </Badge>
            ) : null}
          </div>

          <div className="mt-4 space-y-1 text-sm text-muted-foreground">
            {student.chapters?.name ? <p>{student.chapters.name}</p> : null}
            {upcomingCount > 0 && nextLessonAt ? (
              <p>
                <span className="font-medium text-foreground">
                  {upcomingCount} upcoming lesson{upcomingCount === 1 ? "" : "s"}
                </span>
                {", next "}
                {formatDateTime(nextLessonAt)}
              </p>
            ) : (
              <p>No upcoming lessons</p>
            )}
          </div>

          <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary">
            Open
            <ArrowRight
              className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
              aria-hidden
            />
          </span>
        </Link>
      ))}
    </div>
  )
}
