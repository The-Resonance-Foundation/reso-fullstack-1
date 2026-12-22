import Link from "next/link"
import { redirect } from "next/navigation"
import { ShieldCheck } from "lucide-react"
import { ConversationList } from "@/components/portal/conversation-list"
import { InboxPanes } from "@/components/portal/inbox-panes"
import { NewMessageDialog } from "@/components/portal/new-message-dialog"
import { getDashboardContext } from "@/lib/auth/permissions"
import { getInbox } from "@/lib/data/messages"
import { routes } from "@/lib/routes"

export default async function InboxLayout({ children }: { children: React.ReactNode }) {
  const { hasPortalRole, canAuditMessages } = await getDashboardContext()
  if (!hasPortalRole) redirect(routes.portal.dashboard)

  return (
    <InboxPanes
      list={
        <>
          <div className="flex items-center justify-between gap-3 px-4 pb-3 pt-4">
            <h1 className="text-xl font-bold">Messages</h1>
            <NewMessageDialog />
          </div>
          <ConversationList threads={await getInbox()} />
          <div className="space-y-1.5 border-t border-border px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 text-xs text-muted-foreground">
            <p>Chapter and program leaders can review messages to keep students safe.</p>
            {canAuditMessages ? (
              <Link
                href={routes.portal.messagesAudit}
                className="inline-flex items-center gap-1.5 py-1 font-semibold text-primary underline-offset-4 hover:underline"
              >
                <ShieldCheck className="h-4 w-4" aria-hidden />
                Review member conversations
              </Link>
            ) : null}
          </div>
        </>
      }
    >
      {children}
    </InboxPanes>
  )
}
