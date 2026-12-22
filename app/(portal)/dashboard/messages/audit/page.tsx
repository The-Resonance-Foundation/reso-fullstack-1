import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { ReviewList } from "@/components/portal/message-review-list"
import { PageHeader } from "@/components/portal/page-header"
import { canAuditMessages } from "@/lib/auth/permissions"
import { getReviewableThreads } from "@/lib/data/messages"
import { routes } from "@/lib/routes"

export const metadata: Metadata = {
  title: "Message Review",
  description: "Review member conversations.",
}

export default async function MessageAuditPage() {
  if (!(await canAuditMessages())) redirect(routes.portal.dashboard)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Message Review"
        description="Read conversations between members to keep students safe. You see your own chapter, or every chapter if you oversee them all. Messages between board members are open to the board only. Members are told that leaders can review messages."
      />
      <ReviewList threads={await getReviewableThreads()} />
    </div>
  )
}
