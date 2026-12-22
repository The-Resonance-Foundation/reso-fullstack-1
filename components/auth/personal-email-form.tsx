"use client"

import { confirmNotificationEmail } from "@/app/actions/account"
import { FormError } from "@/components/auth/form-error"
import { useFormAction } from "@/components/forms/use-form-action"
import { Button } from "@/components/ui/button"

export function PersonalEmailForm({ user, token }: { user: string; token: string }) {
  const { state, pending, onSubmit } = useFormAction(confirmNotificationEmail, { quiet: true })

  if (state?.success) {
    return (
      <p role="status" className="text-sm font-medium">
        {state.message}
      </p>
    )
  }

  return (
    <form method="post" onSubmit={onSubmit} className="space-y-4">
      <input type="hidden" name="user" value={user} />
      <input type="hidden" name="token" value={token} />
      <FormError state={state} />
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "One moment..." : "Yes, send them here"}
      </Button>
    </form>
  )
}
