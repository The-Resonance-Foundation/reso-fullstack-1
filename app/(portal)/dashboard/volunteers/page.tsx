import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import { ChapterMembersTable } from "@/components/portal/chapter-member-actions"
import { PageHeader } from "@/components/portal/page-header"
import { Button } from "@/components/ui/button"
import { canApproveVolunteerHours, canRemoveRole, canReviewApplicants } from "@/lib/auth/permissions"
import { getVolunteersForReviewer } from "@/lib/data/members"
import { routes } from "@/lib/routes"

export const metadata: Metadata = {
  title: "Volunteers",
  description: "Manage chapter volunteers.",
}

export default async function VolunteersPage() {
  const allowed = await canReviewApplicants()
  if (!allowed) redirect("/dashboard")

  const [volunteers, canApproveHours, canRemove] = await Promise.all([
    getVolunteersForReviewer(),
    canApproveVolunteerHours(),
    canRemoveRole("volunteer", null),
  ])

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <PageHeader
        title="Volunteers"
        description={
          canRemove
            ? "Everyone who volunteers with us. Removing someone takes away their volunteer role; they can still sign in."
            : "Volunteers who joined through your chapter. To remove someone, ask a program administrator."
        }
        actions={
          canApproveHours ? (
            <Button asChild variant="outline" size="sm">
              <Link href={routes.portal.admin.volunteerHours}>Volunteer hour approvals</Link>
            </Button>
          ) : null
        }
      />
      <ChapterMembersTable members={volunteers} memberType="volunteer" canRemove={canRemove} />
    </div>
  )
}
