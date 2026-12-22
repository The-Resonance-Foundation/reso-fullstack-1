"use client"

import { useEffect, useRef, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { SquarePen } from "lucide-react"
import { listContacts, startConversation } from "@/app/actions/messaging"
import { FormFieldError } from "@/components/forms/form-field-error"
import { useFormAction } from "@/components/forms/use-form-action"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { PeoplePicker } from "@/components/ui/people-picker"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import type { NewMessageContact } from "@/lib/data/messages"
import { routes } from "@/lib/routes"
import { MESSAGE_MAX_LENGTH } from "@/lib/validations/messages"

function NewMessageForm({
  contacts,
  onOpenThread,
}: {
  contacts: NewMessageContact[]
  onOpenThread: (id: string) => void
}) {
  const [recipientId, setRecipientId] = useState("")
  const message = useRef<HTMLTextAreaElement>(null)
  useEffect(() => {
    if (recipientId) message.current?.focus()
  }, [recipientId])
  const { state, pending, onSubmit } = useFormAction(startConversation, {
    onSuccess: (result) => {
      if (result?.conversationId) onOpenThread(result.conversationId)
    },
  })

  function choose(id: string) {
    const threadId = contacts.find((contact) => contact.id === id)?.threadId
    if (threadId) onOpenThread(threadId)
    else setRecipientId(id)
  }

  const listsFamilies = contacts.some((contact) => contact.kind === "Families")

  return (
    <form onSubmit={onSubmit} className="min-w-0 space-y-4">
      <PeoplePicker
        people={contacts}
        value={recipientId}
        onChange={choose}
        name="recipientId"
        label="To"
        placeholder={listsFamilies ? "Search by name, child or chapter" : "Search by name"}
        autoFocus
      />
      <FormFieldError errors={state?.errors?.recipientId} />
      {/* Hidden, not removed, so changing the person keeps what was typed. */}
      <div className="space-y-4" hidden={!recipientId}>
        <div className="space-y-2">
          <Label htmlFor="new-message-body">Message</Label>
          <Textarea
            ref={message}
            id="new-message-body"
            name="body"
            rows={5}
            required
            maxLength={MESSAGE_MAX_LENGTH}
          />
          <FormFieldError errors={state?.errors?.body} />
        </div>
        <Button type="submit" disabled={pending}>
          {pending ? "Sending…" : "Send message"}
        </Button>
      </div>
    </form>
  )
}

export function NewMessageDialog() {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [contacts, setContacts] = useState<NewMessageContact[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [, startLoading] = useTransition()

  function load() {
    setContacts(null)
    setFailed(false)
    startLoading(async () => {
      try {
        setContacts(await listContacts())
      } catch {
        setFailed(true)
      }
    })
  }

  function openThread(id: string) {
    setOpen(false)
    router.push(routes.portal.messageThread(id))
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (next) load()
      }}
    >
      <DialogTrigger asChild>
        <Button size="sm">
          <SquarePen aria-hidden />
          New message
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New message</DialogTitle>
          <DialogDescription>
            Choose who to write to. If you already have a conversation, it opens.
          </DialogDescription>
        </DialogHeader>
        {failed ? (
          <div className="space-y-3 text-sm">
            <p role="alert">The list of people couldn&apos;t be loaded.</p>
            <Button type="button" size="sm" variant="outline" onClick={load}>
              Try again
            </Button>
          </div>
        ) : contacts === null ? (
          <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground" role="status">
            <Spinner size="sm" />
            Finding the people you can write to
          </div>
        ) : contacts.length === 0 ? (
          <p className="py-4 text-sm text-muted-foreground">
            There is nobody to write to yet. Your chapter&apos;s leaders and your matched tutors
            or families will show up here.
          </p>
        ) : (
          <NewMessageForm contacts={contacts} onOpenThread={openThread} />
        )}
      </DialogContent>
    </Dialog>
  )
}
