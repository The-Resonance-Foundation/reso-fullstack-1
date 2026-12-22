"use client"

import { useEffect, useRef, useState } from "react"
import { SendHorizontal } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { MESSAGE_MAX_LENGTH } from "@/lib/validations/messages"

const SHOW_LIMIT_FROM = MESSAGE_MAX_LENGTH - 300

export function MessageComposer({
  recipient,
  onSend,
}: {
  recipient: string
  onSend: (body: string) => void
}) {
  const [body, setBody] = useState("")
  const textarea = useRef<HTMLTextAreaElement>(null)

  // Grows with the text up to the CSS maximum, then scrolls.
  useEffect(() => {
    const element = textarea.current
    if (!element) return
    element.style.height = "auto"
    element.style.height = `${element.scrollHeight + 2}px`
  }, [body])

  function send() {
    const text = body.trim()
    if (!text) return
    onSend(text)
    setBody("")
    textarea.current?.focus()
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        send()
      }}
      className="border-t border-border px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 sm:px-4"
    >
      <div className="flex items-end gap-2">
        <Textarea
          ref={textarea}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          onKeyDown={(event) => {
            const composing = event.nativeEvent.isComposing
            if (event.key === "Enter" && !event.shiftKey && !composing) {
              event.preventDefault()
              send()
            }
          }}
          rows={1}
          maxLength={MESSAGE_MAX_LENGTH}
          aria-label={`Message to ${recipient}`}
          aria-describedby="composer-hint"
          placeholder={`Message ${recipient}`}
          className="max-h-40 min-h-11 flex-1 resize-none py-2.5 text-base md:text-sm"
        />
        <Button
          type="submit"
          size="icon"
          disabled={!body.trim()}
          aria-label="Send message"
          className="h-11 w-11 shrink-0"
        >
          <SendHorizontal aria-hidden />
        </Button>
      </div>
      <div className="mt-1.5 flex justify-between gap-3 px-1 text-xs text-muted-foreground">
        <p id="composer-hint">Enter sends. Shift and Enter starts a new line.</p>
        {body.length >= SHOW_LIMIT_FROM ? (
          <p role="status" className="shrink-0">
            {MESSAGE_MAX_LENGTH - body.length} characters left
          </p>
        ) : null}
      </div>
    </form>
  )
}
