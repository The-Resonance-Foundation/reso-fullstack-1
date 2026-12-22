"use client"

import { useParams } from "next/navigation"
import { cn } from "@/lib/utils"

/**
 * The conversation list beside the open conversation. Phones have room for one
 * of them: the list, until a conversation is opened.
 */
export function InboxPanes({
  list,
  children,
}: {
  list: React.ReactNode
  children: React.ReactNode
}) {
  const threadIsOpen = Boolean(useParams().conversationId)
  return (
    <div className="-mx-4 -my-6 flex h-[calc(100dvh-4rem)] overflow-hidden bg-card md:mx-0 md:my-0 md:h-[calc(100dvh-8rem)] md:min-h-96 md:rounded-[20px] md:border md:border-border">
      <section
        aria-label="Conversations"
        className={cn(
          "w-full min-w-0 flex-col md:flex md:w-72 md:shrink-0 md:border-r md:border-border xl:w-96",
          threadIsOpen ? "hidden" : "flex"
        )}
      >
        {list}
      </section>
      <div className={cn("min-w-0 flex-1 md:flex", threadIsOpen ? "flex" : "hidden")}>
        {children}
      </div>
    </div>
  )
}
