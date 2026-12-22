import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { MessageThread } from "@/components/portal/message-thread"
import { verifySession } from "@/lib/auth/session"
import { getLatestMessages, getThread } from "@/lib/data/messages"
import { routes } from "@/lib/routes"

export const metadata: Metadata = { title: "Message Review" }

export default async function ReviewConversationPage({
  params,
}: {
  params: Promise<{ conversationId: string }>
}) {
  const { conversationId } = await params
  const [user, thread] = await Promise.all([verifySession(), getThread(conversationId)])
  if (!thread?.canReview) notFound()

  return (
    <div className="flex h-[calc(100dvh-7rem)] min-h-96 overflow-hidden rounded-[20px] border border-border bg-card md:h-[calc(100dvh-8rem)]">
      <MessageThread
        conversationId={conversationId}
        initialMessages={await getLatestMessages(conversationId, { withDeletedText: true })}
        currentUserId={user.id}
        names={Object.fromEntries(thread.members.map((member) => [member.id, member.name]))}
        title={thread.members.map((member) => member.name).join(" and ")}
        subtitle={[
          thread.chapter ?? "No chapter",
          thread.student && `About ${thread.student}`,
        ]
          .filter(Boolean)
          .join(" · ")}
        back={{ href: routes.portal.messagesAudit, label: "Back", alwaysShown: true }}
        readOnlyReason="You are reviewing this conversation, including deleted messages. Nothing can be sent from here."
        showDeleted
      />
    </div>
  )
}
