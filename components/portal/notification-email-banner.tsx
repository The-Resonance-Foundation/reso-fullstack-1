"use client"

import { useState, useTransition } from "react"
import { MailPlus, Pencil } from "lucide-react"
import { clearNotificationEmail, updateNotificationEmail } from "@/app/actions/account"
import { FormFieldError } from "@/components/forms/form-field-error"
import { toastResult } from "@/components/forms/run-action"
import { useFormAction } from "@/components/forms/use-form-action"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

function EmailForm({
  currentEmail,
  onClose,
}: {
  currentEmail: string | null
  onClose: () => void
}) {
  const { state, pending, onSubmit } = useFormAction(updateNotificationEmail, { quiet: true })

  // The next step is in their inbox, so this stays up instead of being a toast.
  if (state?.success) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <p role="status" className="text-sm font-medium">
          {state.message}
        </p>
        <Button type="button" variant="outline" size="sm" onClick={onClose}>
          Close
        </Button>
      </div>
    )
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-wrap items-end gap-3">
      <div className="min-w-0 flex-1 basis-60 space-y-1.5">
        <Label htmlFor="notificationEmail">Personal email</Label>
        <Input
          id="notificationEmail"
          name="notificationEmail"
          type="email"
          required
          defaultValue={currentEmail ?? ""}
          placeholder="you@example.com"
          autoComplete="email"
        />
        <FormFieldError errors={state?.errors?.notificationEmail} />
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Saving..." : "Save"}
      </Button>
      <Button type="button" variant="ghost" onClick={onClose} disabled={pending}>
        Cancel
      </Button>
      {state?.message ? (
        <p role="alert" className="w-full text-sm text-destructive">
          {state.message}
        </p>
      ) : null}
    </form>
  )
}

function RemoveEmailButton() {
  const [pending, startTransition] = useTransition()
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => startTransition(async () => toastResult(await clearNotificationEmail()))}
      className="underline-offset-2 hover:underline disabled:opacity-50"
    >
      {pending ? "Removing..." : "Remove"}
    </button>
  )
}

export function NotificationEmailBanner({
  notificationEmail,
  accountEmail,
}: {
  notificationEmail: string | null
  accountEmail: string
}) {
  const [editing, setEditing] = useState(false)

  // Set and not being changed: a quiet one-line reminder, no banner.
  if (notificationEmail && !editing) {
    return (
      <p className="animate-fade-up flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
        <MailPlus className="h-3.5 w-3.5 shrink-0" aria-hidden />
        Emails also go to <strong className="font-medium">{notificationEmail}</strong>
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="inline-flex items-center gap-1 text-primary underline-offset-2 hover:underline"
        >
          <Pencil className="h-3 w-3" aria-hidden />
          Change
        </button>
        <RemoveEmailButton />
      </p>
    )
  }

  if (!editing) {
    return (
      <section className="animate-fade-up flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-gold bg-gold-soft px-4 py-3">
        <p className="flex min-w-0 flex-1 basis-60 items-center gap-2.5 text-sm">
          <MailPlus className="h-4.5 w-4.5 shrink-0 text-primary" aria-hidden />
          Want portal emails at a personal address too?
        </p>
        <Button type="button" size="sm" onClick={() => setEditing(true)}>
          Add an address
        </Button>
      </section>
    )
  }

  return (
    <section className="animate-fade-up rounded-2xl border border-gold bg-gold-soft p-4 md:p-5">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gold">
          <MailPlus className="h-4.5 w-4.5 text-primary" aria-hidden />
        </span>
        <div className="min-w-0 flex-1 space-y-3">
          <div>
            <h2 className="text-base font-bold">
              {notificationEmail ? "Change your personal email" : "Add a personal email"}
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Portal emails go to <strong className="font-medium">{accountEmail}</strong>.
              Add a personal address and they will go to both.
            </p>
          </div>
          <EmailForm
            currentEmail={notificationEmail}
            onClose={() => setEditing(false)}
          />
        </div>
      </div>
    </section>
  )
}
