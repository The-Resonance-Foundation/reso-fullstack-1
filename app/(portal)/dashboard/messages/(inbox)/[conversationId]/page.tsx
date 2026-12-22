import type { Metadata } from "next"
import { notFound, redirect } from "next/navigation"
import { MessageThread } from "@/components/portal/message-thread"
import { getProfile, verifySession } from "@/lib/auth/session"
import { getLatestMessages, getThread } from "@/lib/data/messages"
import { whyReadOnly } from "@/lib/messaging/posting"
import { routes } from "@/lib/routes"

type PageProps = { params: Promise<{ conversationId: string }> }

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const thread = await getThread((await params).conversationId)
  return { title: thread?.isMember ? `${thread.person.name} | Messages` : "Messages" }
}

export default async function ConversationPage({ params }: PageProps) {
  const { conversationId } = await params
  const [user, profile, thread] = await Promise.all([
    verifySession(),
    getProfile(),
    getThread(conversationId),
  ])
  if (!thread) notFound()
  if (!thread.isMember) redirect(routes.portal.messagesReview(conversationId))

  const [messages, readOnlyReason] = await Promise.all([
    getLatestMessages(conversationId),
    whyReadOnly(
      user.id,
      thread,
      thread.members.map((member) => member.id)
    ),
  ])

  return (
    <MessageThread
      key={conversationId}
      conversationId={conversationId}
      initialMessages={messages}
      currentUserId={user.id}
      names={{
        ...Object.fromEntries(thread.members.map((member) => [member.id, member.name])),
        [user.id]: profile?.full_name ?? "You",
      }}
      title={thread.person.name}
      subtitle={
        thread.student ? `${thread.person.detail} · About ${thread.student}` : thread.person.detail
      }
      back={{ href: routes.portal.messages, label: "Back" }}
      readOnlyReason={readOnlyReason}
      unread={thread.unread}
    />
  )
}
