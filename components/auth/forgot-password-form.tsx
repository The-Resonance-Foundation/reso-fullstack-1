"use client"

import Link from "next/link"
import { requestPasswordReset } from "@/app/actions/auth"
import { FormError } from "@/components/auth/form-error"
import { TurnstileWidget } from "@/components/auth/turnstile-widget"
import { FormFieldError } from "@/components/forms/form-field-error"
import { useFormAction } from "@/components/forms/use-form-action"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { routes } from "@/lib/routes"

export function ForgotPasswordForm() {
  const { state, pending, onSubmit } = useFormAction(requestPasswordReset, { quiet: true })

  if (state?.success) {
    return (
      <div className="space-y-4">
        <div
          role="status"
          className="rounded-lg border border-primary/20 bg-primary/5 p-4 text-sm"
        >
          <p className="font-medium text-foreground">{state.message}</p>
          <p className="mt-2 text-muted-foreground">
            Check your spam folder if you don&apos;t see it within a few minutes.
          </p>
        </div>
        <Button asChild variant="outline" className="w-full">
          <Link href={routes.auth.login}>Back to log in</Link>
        </Button>
      </div>
    )
  }

  return (
    <form method="post" onSubmit={onSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input id="email" name="email" type="email" autoComplete="email" required />
        <FormFieldError errors={state?.errors?.email} />
      </div>

      <FormError state={state} />
      <TurnstileWidget resetSignal={state} />

      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Sending..." : "Send reset link"}
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        Remember your password?{" "}
        <Link href={routes.auth.login} className="text-primary hover:underline">
          Log in
        </Link>
      </p>
    </form>
  )
}
