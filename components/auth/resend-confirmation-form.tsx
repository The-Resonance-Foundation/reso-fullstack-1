"use client"

import { resendSignupConfirmation } from "@/app/actions/auth"
import { FormError } from "@/components/auth/form-error"
import { TurnstileWidget } from "@/components/auth/turnstile-widget"
import { useFormAction } from "@/components/forms/use-form-action"
import { Button } from "@/components/ui/button"

export function ResendConfirmationForm({ email }: { email: string }) {
  const { state, pending, onSubmit } = useFormAction(resendSignupConfirmation, { quiet: true })

  return (
    <form method="post" onSubmit={onSubmit} className="space-y-3">
      <input type="hidden" name="email" value={email} />
      <TurnstileWidget resetSignal={state} />
      <Button type="submit" variant="outline" size="sm" disabled={pending}>
        {pending ? "Sending..." : "Resend confirmation email"}
      </Button>
      <FormError state={state} />
      {state?.success ? (
        <p role="status" className="text-sm text-primary">
          {state.message}
        </p>
      ) : null}
    </form>
  )
}
