import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { AddResourceDialog } from "@/components/portal/add-resource-dialog"
import { ResourcesList } from "@/components/portal/resources-panel"
import { PageHeader } from "@/components/portal/page-header"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { canReviewApplicants } from "@/lib/auth/permissions"
import { getManagedChapters } from "@/lib/data/chapters"
import { getChapterDocs } from "@/lib/data/resources"

export const metadata: Metadata = {
  title: "Chapter documents",
  description: "Chapter-wide documents and resources.",
}

export default async function ChapterDocsPage() {
  const allowed = await canReviewApplicants()
  if (!allowed) redirect("/dashboard")

  const [chapters, docs] = await Promise.all([
    getManagedChapters(),
    getChapterDocs(),
  ])

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <PageHeader
        title="Chapter documents"
        description="Policies, handbooks, and anything else shared with a whole chapter."
        actions={<AddResourceDialog chapters={chapters} />}
      />

      <Card className="animate-fade-up">
        <CardHeader>
          <CardTitle className="text-lg">Documents</CardTitle>
        </CardHeader>
        <CardContent>
          <ResourcesList resources={docs} deletableIds={docs.map((doc) => doc.id)} />
        </CardContent>
      </Card>
    </div>
  )
}
