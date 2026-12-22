import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { AddResourceDialog } from "@/components/portal/add-resource-dialog"
import { ResourcesList } from "@/components/portal/resources-panel"
import { PageHeader } from "@/components/portal/page-header"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  canAccessPortalFeatures,
  isTutorAccount,
  runsChapter,
  tutorsInChapter,
} from "@/lib/auth/role-rules"
import { getUserRoles, verifySession } from "@/lib/auth/session"
import { getAllChapters } from "@/lib/data/chapters"
import { getAssignedStudentsForTutor } from "@/lib/data/tutoring"
import { getResourcesForUser } from "@/lib/data/resources"

export const metadata: Metadata = {
  title: "Resources",
  description: "Sheet music, links, and learning materials.",
}

export default async function ResourcesPage() {
  const [user, roles] = await Promise.all([verifySession(), getUserRoles()])
  if (!canAccessPortalFeatures(roles)) redirect("/dashboard")

  const [allChapters, resources, myStudents] = await Promise.all([
    getAllChapters(),
    getResourcesForUser(),
    isTutorAccount(roles) ? getAssignedStudentsForTutor() : [],
  ])

  const chapters = allChapters.filter(
    (chapter) => runsChapter(roles, chapter.id) || tutorsInChapter(roles, chapter.id)
  )
  const deletableIds = resources
    .filter(
      ({ chapter_id, uploaded_by }) =>
        runsChapter(roles, chapter_id) ||
        (uploaded_by === user.id && tutorsInChapter(roles, chapter_id))
    )
    .map((resource) => resource.id)

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <PageHeader
        title="Resources"
        description="Sheet music, links, and files shared with you."
        actions={
          chapters.length ? <AddResourceDialog chapters={chapters} students={myStudents} /> : null
        }
      />

      <Card className="animate-fade-up">
        <CardHeader>
          <CardTitle className="text-lg">Shared with you</CardTitle>
        </CardHeader>
        <CardContent>
          <ResourcesList resources={resources} deletableIds={deletableIds} />
        </CardContent>
      </Card>
    </div>
  )
}
