"use client"

import { TimeAgo } from "@/components/time-ago"
import { useState } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { Search } from "lucide-react"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Input } from "@/components/ui/input"
import type { InboxThread } from "@/lib/data/messages"
import { messagePreview } from "@/lib/messaging/text"
import { routes } from "@/lib/routes"
import { cn, initials } from "@/lib/utils"

function matches({ person, student, chapter, lastMessage }: InboxThread, query: string) {
  const text = [person.name, person.detail, student, chapter, lastMessage?.body]
    .join(" ")
    .toLowerCase()
  return query.toLowerCase().split(/\s+/).every((word) => text.includes(word))
}

function ConversationRow({ thread, open }: { thread: InboxThread; open: boolean }) {
  const { person, student, lastMessage, unread } = thread
  const mine = lastMessage && lastMessage.senderId !== person.id
  return (
    <Link
      href={routes.portal.messageThread(thread.id)}
      aria-current={open ? "page" : undefined}
      className={cn(
        "flex gap-3 rounded-xl px-3 py-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
        open ? "bg-secondary" : "hover:bg-muted"
      )}
    >
      <Avatar>
        <AvatarFallback>{initials(person.name)}</AvatarFallback>
      </Avatar>
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-2">
          <span className={cn("truncate text-sm", unread ? "font-bold" : "font-semibold")}>
            {person.name}
          </span>
          {lastMessage ? (
            <span
              className="shrink-0 text-xs text-muted-foreground"
              suppressHydrationWarning
            >
              <TimeAgo at={lastMessage.createdAt} />
            </span>
          ) : null}
        </span>
        <span className="block truncate text-xs text-muted-foreground">
          {person.detail}
          {student ? ` · About ${student}` : ""}
        </span>
        <span className="mt-1 flex items-center gap-2">
          <span
            className={cn(
              "min-w-0 flex-1 truncate text-sm",
              unread ? "font-semibold text-foreground" : "text-muted-foreground"
            )}
          >
            {mine ? "You: " : ""}
            {lastMessage ? messagePreview(lastMessage.body) : "No messages yet"}
          </span>
          {unread ? (
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-gold ring-1 ring-navy">
              <span className="sr-only">Unread</span>
            </span>
          ) : null}
        </span>
      </span>
    </Link>
  )
}

export function ConversationList({ threads }: { threads: InboxThread[] }) {
  const { conversationId } = useParams<{ conversationId?: string }>()
  const [query, setQuery] = useState("")
  const found = query.trim() ? threads.filter((t) => matches(t, query.trim())) : threads

  if (!threads.length) {
    return (
      <p className="flex-1 px-5 py-8 text-center text-sm text-muted-foreground">
        No conversations yet. Press New message to write to someone. When a tutor is matched
        with a student, their chat with the parent opens here by itself.
      </p>
    )
  }

  return (
    <>
      <div className="relative px-4 pb-3">
        <Search
          aria-hidden
          className="pointer-events-none absolute left-7 top-3 h-4 w-4 text-muted-foreground"
        />
        <Input
          type="search"
          aria-label="Search conversations"
          placeholder="Search conversations"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="pl-9"
        />
      </div>
      <ul className="min-h-0 flex-1 space-y-0.5 overflow-y-auto overscroll-contain px-2 pb-2">
        {found.map((thread) => (
          <li key={thread.id}>
            <ConversationRow thread={thread} open={thread.id === conversationId} />
          </li>
        ))}
        {found.length === 0 ? (
          <li className="px-3 py-8 text-center text-sm text-muted-foreground">
            No conversation matches that search.
          </li>
        ) : null}
      </ul>
    </>
  )
}
