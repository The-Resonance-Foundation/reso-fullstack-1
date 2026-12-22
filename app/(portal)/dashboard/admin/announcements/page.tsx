import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { AnnouncementComposer, AnnouncementList } from "@/components/portal/announcements-panel"
import { PageHeader } from "@/components/portal/page-header"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { canReviewApplicants } from "@/lib/auth/permissions"
import { getActiveRoleNames } from "@/lib/auth/session"
import { isBoard } from "@/types/enums"
import { getManagedChapters } from "@/lib/data/chapters"
import { getAnnouncementsForUser } from "@/lib/data/announcements"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Publish announcements",
  description: "Send chapter or organization announcements.",
}

export default async function AdminAnnouncementsPage() {
  if (!(await canReviewApplicants())) redirect("/dashboard")

  const [roleNames, chapters, announcements] = await Promise.all([
    getActiveRoleNames(),
    getManagedChapters(),
    getAnnouncementsForUser(),
  ])
  const onBoard = isBoard(roleNames)
  const managedIds = new Set(chapters.map((chapter) => chapter.id))
  const editable = announcements.filter((announcement) =>
    announcement.chapter_id ? managedIds.has(announcement.chapter_id) : onBoard
  )

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <PageHeader
        title="Publish announcements"
        description="Share news with a chapter. Board members can also post to everyone."
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">New announcement</CardTitle>
          <CardDescription>
            Everyone it goes to gets a notification and an email.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AnnouncementComposer
            chapters={chapters.filter((chapter) => chapter.status === "active")}
            canPostToEveryone={onBoard}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Recent announcements</CardTitle>
          <CardDescription>Newest first</CardDescription>
        </CardHeader>
        <CardContent>
          <AnnouncementList
            announcements={announcements}
            editableIds={editable.map((announcement) => announcement.id)}
          />
        </CardContent>
      </Card>
    </div>
  )
}
