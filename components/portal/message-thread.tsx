"use client"

import { toFormData } from "@/components/forms/run-action"
import { useEffect, useEffectEvent, useReducer, useRef, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeft, Lock } from "lucide-react"
import { toast } from "sonner"
import { deleteMessage, sendMessage } from "@/app/actions/messaging"
import { markConversationRead } from "@/app/actions/notifications"
import { MessageBubble, PendingBubble } from "@/components/portal/message-bubble"
import { MessageComposer } from "@/components/portal/message-composer"
import { MessageScroller } from "@/components/portal/message-scroller"
import { useLiveRows } from "@/components/portal/use-live-rows"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import type { ThreadMessage } from "@/lib/data/messages"
import { formatTime } from "@/lib/format/date"
import {
  groupByDay,
  mergeMessages,
  threadReducer,
  type MessageGroup,
} from "@/lib/messaging/thread"
import { getSupabaseOrThrow } from "@/lib/supabase/client"
import { cn, initials } from "@/lib/utils"

const EARLIER_PAGE = 100
const NOT_SENT = "Not sent. Check your connection."

type MessageThreadProps = {
  conversationId: string
  /** The latest messages when the page was loaded. */
  initialMessages: ThreadMessage[]
  currentUserId: string
  /** Names of everyone in the conversation, by user id. */
  names: Record<string, string>
  title: string
  subtitle: string
  back: { href: string; label: string; alwaysShown?: boolean }
  /** Why nothing can be written here. Leave out to show the message box. */
  readOnlyReason?: string | null
  /** There is a notification about this conversation to clear. */
  unread?: boolean
  /** For leaders reviewing the conversation. */
  showDeleted?: boolean
}

function Group({
  group,
  mine,
  name,
  onDelete,
}: {
  group: MessageGroup
  mine: boolean
  name: string
  onDelete?: (message: ThreadMessage) => Promise<void>
}) {
  const last = group.messages[group.messages.length - 1]
  return (
    <li className={cn("flex items-end gap-2", mine && "justify-end")}>
      {mine ? null : (
        <Avatar className="mb-5 h-8 w-8">
          <AvatarFallback className="text-xs">{initials(name)}</AvatarFallback>
        </Avatar>
      )}
      <div
        className={cn(
          "flex min-w-0 max-w-[85%] flex-col gap-0.5 sm:max-w-[75%]",
          mine ? "items-end" : "items-start"
        )}
      >
        <p className={cn("px-1 text-xs font-medium text-muted-foreground", mine && "sr-only")}>
          {mine ? "You" : name}
        </p>
        {group.messages.map((message) => (
          <MessageBubble
            key={message.id}
            message={message}
            mine={mine}
            onDelete={mine && onDelete && !message.deleted_at ? () => onDelete(message) : undefined}
          />
        ))}
        <p className="px-1 text-xs text-muted-foreground">{formatTime(last.created_at)}</p>
      </div>
    </li>
  )
}

export function MessageThread({
  conversationId,
  initialMessages,
  currentUserId,
  names,
  title,
  subtitle,
  back,
  readOnlyReason,
  unread = false,
  showDeleted = false,
}: MessageThreadProps) {
  const router = useRouter()
  const [{ live, pending }, dispatch] = useReducer(threadReducer, {
    live: initialMessages,
    pending: [],
  })
  // Each refresh brings only the latest page; what was already here stays.
  useEffect(() => dispatch({ type: "loaded", messages: initialMessages }), [initialMessages])
  const nextKey = useRef(0)

  const messages = mergeMessages(initialMessages, live).filter(
    (message) => showDeleted || !message.deleted_at
  )
  const newest = messages.at(-1)
  const newestPending = pending.at(-1)

  const [hasEarlier, setHasEarlier] = useState(initialMessages.length === EARLIER_PAGE)
  const [loadingEarlier, setLoadingEarlier] = useState(false)

  useLiveRows<ThreadMessage>({
    table: "messages",
    filter: `conversation_id=eq.${conversationId}`,
    onInsert: (message) =>
      dispatch({ type: "received", message, mine: message.sender_id === currentUserId }),
    onUpdate: (message) => dispatch({ type: "changed", message }),
  })

  // Opening the conversation, or coming back to its tab, counts as reading it.
  const markRead = useEffectEvent(() => {
    if (unread && document.visibilityState === "visible") markConversationRead(conversationId)
  })
  useEffect(() => markRead(), [unread])
  useEffect(() => {
    // A phone stops listening in the background, so catch up on return.
    const onVisible = () => {
      if (document.visibilityState !== "visible") return
      markRead()
      router.refresh()
    }
    document.addEventListener("visibilitychange", onVisible)
    return () => document.removeEventListener("visibilitychange", onVisible)
  }, [router])

  async function send(body: string, key = `pending-${nextKey.current++}`) {
    dispatch({ type: "sending", key, body })
    try {
      const result = await sendMessage(undefined, toFormData({ conversationId, body }))
      if (result?.sent) dispatch({ type: "sent", key, message: result.sent })
      else dispatch({ type: "failed", key, error: result?.message ?? NOT_SENT })
    } catch {
      dispatch({ type: "failed", key, error: NOT_SENT })
    }
  }

  async function remove(message: ThreadMessage) {
    const result = await deleteMessage(message.id)
    if (result?.success) {
      const deleted = { ...message, deleted_at: new Date().toISOString() }
      dispatch({ type: "changed", message: deleted })
    } else {
      toast.error(result?.message)
    }
  }

  async function loadEarlier() {
    setLoadingEarlier(true)
    let query = getSupabaseOrThrow()
      .from("messages")
      .select("id, conversation_id, sender_id, body, created_at, deleted_at")
      .eq("conversation_id", conversationId)
      .lt("created_at", messages[0].created_at)
      .order("created_at", { ascending: false })
      .limit(EARLIER_PAGE)
    if (!showDeleted) query = query.is("deleted_at", null)
    const { data, error } = await query
    setLoadingEarlier(false)
    if (error) {
      toast.error("Earlier messages couldn't be loaded. Please try again.")
      return
    }
    setHasEarlier(data.length === EARLIER_PAGE)
    dispatch({ type: "loaded", messages: data })
  }

  return (
    <section aria-label={`Conversation with ${title}`} className="flex min-w-0 flex-1 flex-col">
      <header className="flex items-center gap-3 border-b border-border px-3 py-3 sm:px-4">
        <Button
          asChild
          variant="ghost"
          size="sm"
          className={cn("-ml-1 shrink-0 px-2", !back.alwaysShown && "md:hidden")}
        >
          <Link href={back.href}>
            <ArrowLeft aria-hidden />
            {back.label}
          </Link>
        </Button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-base font-semibold">{title}</h1>
          <p className="truncate text-xs text-muted-foreground">{subtitle}</p>
        </div>
      </header>

      <MessageScroller
        firstId={messages[0]?.id}
        lastId={newestPending ? `${newestPending.key} ${newestPending.error}` : newest?.id}
        lastIsMine={Boolean(newestPending) || newest?.sender_id === currentUserId}
      >
        {hasEarlier ? (
          <div className="pb-3 text-center">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={loadingEarlier}
              onClick={loadEarlier}
            >
              {loadingEarlier ? "Loading…" : "Show earlier messages"}
            </Button>
          </div>
        ) : null}
        {messages.length + pending.length === 0 ? (
          <p className="py-12 text-center text-sm text-muted-foreground">
            {readOnlyReason
              ? "No messages were sent here."
              : "No messages yet. Write the first one below."}
          </p>
        ) : null}
        {groupByDay(messages).map((day) => (
          <section key={day.key} aria-label={day.label}>
            <p className="py-3 text-center text-xs font-semibold text-muted-foreground">
              {day.label}
            </p>
            <ol className="space-y-3">
              {day.groups.map((group) => (
                <Group
                  key={group.messages[0].id}
                  group={group}
                  mine={group.senderId === currentUserId}
                  name={names[group.senderId] ?? "Former member"}
                  onDelete={showDeleted ? undefined : remove}
                />
              ))}
            </ol>
          </section>
        ))}
        {pending.length ? (
          <ol className="mt-3 space-y-3">
            {pending.map((message) => (
              <PendingBubble
                key={message.key}
                message={message}
                onRetry={() => send(message.body, message.key)}
                onDiscard={() => dispatch({ type: "discarded", key: message.key })}
              />
            ))}
          </ol>
        ) : null}
      </MessageScroller>

      {readOnlyReason ? (
        <p className="flex items-start gap-2 border-t border-border bg-muted px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 text-sm">
          <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          {readOnlyReason}
        </p>
      ) : (
        <MessageComposer recipient={title} onSend={send} />
      )}
    </section>
  )
}
