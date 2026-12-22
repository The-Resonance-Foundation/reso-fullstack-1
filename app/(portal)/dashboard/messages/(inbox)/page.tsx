import type { Metadata } from "next"
import { MessageSquare } from "lucide-react"

export const metadata: Metadata = {
  title: "Messages",
  description: "Conversations with your tutors, families and chapter.",
}

/** The space beside the list while no conversation is open. */
export default function MessagesPage() {
  return (
    <div className="m-auto flex max-w-xs flex-col items-center gap-3 p-6 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-primary">
        <MessageSquare aria-hidden />
      </span>
      <p className="text-sm text-muted-foreground">
        Pick a conversation to read it, or press New message to write to someone.
      </p>
    </div>
  )
}
