"use client"

import { TimeAgo } from "@/components/time-ago"
import { useState } from "react"
import Link from "next/link"
import { MessageSquare, Search } from "lucide-react"
import { EmptyState } from "@/components/ui/empty-state"
import { Input } from "@/components/ui/input"
import type { ThreadSummary } from "@/lib/data/messages"
import { messagePreview } from "@/lib/messaging/text"
import { routes } from "@/lib/routes"

function matches({ members, student, chapter }: ThreadSummary, query: string) {
  const text = [...members.map((member) => member.name), student, chapter].join(" ").toLowerCase()
  return query.toLowerCase().split(/\s+/).every((word) => text.includes(word))
}

export function ReviewList({ threads }: { threads: ThreadSummary[] }) {
  const [query, setQuery] = useState("")
  const found = query.trim() ? threads.filter((t) => matches(t, query.trim())) : threads

  if (!threads.length) {
    return (
      <EmptyState
        icon={<MessageSquare aria-hidden />}
        title="No conversations yet"
        description="Conversations between members you oversee will appear here."
      />
    )
  }

  return (
    <div className="surface-card overflow-hidden">
      <div className="relative border-b border-border p-4">
        <Search
          aria-hidden
          className="pointer-events-none absolute left-7 top-7 h-4 w-4 text-muted-foreground"
        />
        <Input
          type="search"
          aria-label="Search conversations"
          placeholder="Search by member, student or chapter"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="pl-9"
        />
      </div>
      <ul className="divide-y divide-border">
        {found.map((thread) => (
          <li key={thread.id}>
            <Link
              href={routes.portal.messagesReview(thread.id)}
              className="block px-4 py-3.5 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
            >
              <span className="flex items-baseline justify-between gap-3">
                <span className="truncate text-sm font-semibold">
                  {thread.members.map((member) => member.name).join(" and ")}
                </span>
                <span
                  className="shrink-0 text-xs text-muted-foreground"
                  suppressHydrationWarning
                >
                  <TimeAgo at={thread.activeAt} />
                </span>
              </span>
              <span className="block truncate text-xs text-muted-foreground">
                {thread.chapter ?? "No chapter"}
                {thread.student ? ` · About ${thread.student}` : ""}
              </span>
              <span className="mt-1 block truncate text-sm text-muted-foreground">
                {thread.lastMessage ? messagePreview(thread.lastMessage.body) : "No messages yet"}
              </span>
            </Link>
          </li>
        ))}
        {found.length === 0 ? (
          <li className="px-4 py-8 text-center text-sm text-muted-foreground">
            No conversation matches that search.
          </li>
        ) : null}
      </ul>
    </div>
  )
}
