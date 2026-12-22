import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { GraduationCap, Music } from "lucide-react"
import { AddStudentDialog } from "@/components/portal/add-student-form"
import { PageHeader } from "@/components/portal/page-header"
import { StatusBadge } from "@/components/portal/status-badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { EmptyState } from "@/components/ui/empty-state"
import { getParentChapterOptions, getStudentsForParent } from "@/lib/data/families"
import { isParentAccount } from "@/lib/auth/permissions"
import { formatDate } from "@/lib/format/date"
import { initials } from "@/lib/utils"

export const metadata: Metadata = {
  title: "My Students",
  description: "Manage students linked to your parent account.",
}

export default async function StudentsPage() {
  const isParent = await isParentAccount()
  if (!isParent) redirect("/dashboard")

  const [students, chapters] = await Promise.all([
    getStudentsForParent(),
    getParentChapterOptions(),
  ])

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <PageHeader
        title="My students"
        description="Every child in your family, under one login. Your chapter reviews each new student before lessons begin."
        actions={<AddStudentDialog chapters={chapters} />}
      />

      {students.length === 0 ? (
        <EmptyState
          icon={<GraduationCap aria-hidden />}
          title="No students yet"
          description="Add a student and your chapter will review them. Lessons can begin after that."
          action={
            <AddStudentDialog
              chapters={chapters}
              trigger={<Button>Add your first student</Button>}
            />
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {students.map((student, index) => {
            const fullName = `${student.first_name} ${student.last_name}`.trim()
            return (
              <Card
                key={student.id}
                className="animate-fade-up"
                style={{ "--stagger-index": index } as React.CSSProperties}
              >
                <CardContent className="space-y-4 pt-6">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar>
                        <AvatarFallback>{initials(fullName)}</AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="truncate font-medium">{fullName}</p>
                        {student.instrument ? (
                          <p className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Music className="h-3 w-3 shrink-0" aria-hidden />
                            <span className="truncate">{student.instrument}</span>
                          </p>
                        ) : null}
                      </div>
                    </div>
                    <StatusBadge status={student.status} />
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {student.skill_level ? (
                      <Badge variant="secondary" className="capitalize">
                        {student.skill_level}
                      </Badge>
                    ) : null}
                    {student.chapters?.name ? (
                      <Badge variant="outline">{student.chapters.name}</Badge>
                    ) : null}
                  </div>

                  {student.status === "pending" ? (
                    <p className="text-xs text-muted-foreground">
                      Your chapter is reviewing this student. Lessons can begin once they are
                      approved.
                    </p>
                  ) : null}
                  {student.status === "rejected" ? (
                    <p className="text-xs text-destructive">
                      This student wasn&apos;t approved. Contact your chapter to find out why.
                    </p>
                  ) : null}

                  <p className="text-xs text-muted-foreground">
                    Added {formatDate(student.created_at)}
                  </p>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
