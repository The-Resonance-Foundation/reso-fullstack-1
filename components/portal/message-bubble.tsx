import { Trash2 } from "lucide-react"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import type { ThreadMessage } from "@/lib/data/messages"
import { splitLinks } from "@/lib/messaging/text"
import type { PendingMessage } from "@/lib/messaging/thread"
import { cn } from "@/lib/utils"

function MessageText({ body }: { body: string }) {
  return splitLinks(body).map(({ text, href }, index) =>
    href ? (
      <a
        key={index}
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="break-all underline underline-offset-2"
      >
        {text}
      </a>
    ) : (
      text
    )
  )
}

const bubble = "min-w-0 whitespace-pre-wrap wrap-anywhere rounded-2xl px-3.5 py-2 text-sm"

export function MessageBubble({
  message,
  mine,
  onDelete,
}: {
  message: ThreadMessage
  mine: boolean
  onDelete?: () => Promise<void>
}) {
  return (
    <div className={cn("group flex max-w-full items-center gap-1", mine && "flex-row-reverse")}>
      {message.deleted_at ? (
        <div className={cn(bubble, "border border-dashed border-input text-muted-foreground")}>
          <p className="text-xs font-semibold">Deleted by the sender</p>
          <MessageText body={message.body} />
        </div>
      ) : (
        <div
          className={cn(
            bubble,
            mine ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"
          )}
        >
          <MessageText body={message.body} />
        </div>
      )}
      {onDelete ? (
        <ConfirmDialog
          trigger={
            <button
              type="button"
              aria-label="Delete message"
              className="shrink-0 rounded-full p-2 text-muted-foreground transition-opacity hover:bg-muted hover:text-destructive focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100"
            >
              <Trash2 className="h-4 w-4" aria-hidden />
            </button>
          }
          title="Delete this message?"
          description="It disappears for everyone in this conversation. Chapter and program leaders can still review it."
          confirmLabel="Delete message"
          onConfirm={onDelete}
        />
      ) : null}
    </div>
  )
}

export function PendingBubble({
  message,
  onRetry,
  onDiscard,
}: {
  message: PendingMessage
  onRetry: () => void
  onDiscard: () => void
}) {
  return (
    <li className="flex flex-col items-end gap-1">
      <div className={cn(bubble, "max-w-[85%] bg-primary text-primary-foreground sm:max-w-[75%]")}>
        <MessageText body={message.body} />
      </div>
      {message.error ? (
        <div role="alert" className="max-w-[85%] text-right text-xs text-destructive">
          <p>{message.error}</p>
          <button type="button" onClick={onRetry} className="py-1 font-semibold underline">
            Try again
          </button>
          <button
            type="button"
            onClick={onDiscard}
            className="ml-4 py-1 font-semibold underline"
          >
            Remove
          </button>
        </div>
      ) : (
        <p className="px-1 text-xs text-muted-foreground">Sending…</p>
      )}
    </li>
  )
}
