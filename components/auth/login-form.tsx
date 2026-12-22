"use client"

import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { login } from "@/app/actions/auth"
import { FormError } from "@/components/auth/form-error"
import { ResendConfirmationForm } from "@/components/auth/resend-confirmation-form"
import { TurnstileWidget } from "@/components/auth/turnstile-widget"
import { FormFieldError } from "@/components/forms/form-field-error"
import { useFormAction } from "@/components/forms/use-form-action"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { loginNotice } from "@/lib/auth/error-messages"
import { routes } from "@/lib/routes"

export function LoginForm() {
  const searchParams = useSearchParams()
  const notice = loginNotice(searchParams.get("error"))
  const { state, pending, onSubmit } = useFormAction(login, { quiet: true })

  return (
    <div className="space-y-4">
      <form method="post" onSubmit={onSubmit} className="space-y-4">
        <input type="hidden" name="next" value={searchParams.get("next") ?? ""} />

        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" autoComplete="email" required />
          <FormFieldError errors={state?.errors?.email} />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <Link
              href={routes.auth.forgotPassword}
              className="text-sm text-primary hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
          <FormFieldError errors={state?.errors?.password} />
        </div>

        <FormError state={state ?? (notice ? { message: notice } : undefined)} />

        <TurnstileWidget resetSignal={state} />

        <Button type="submit" className="w-full" disabled={pending}>
          {pending ? "Signing in..." : "Log In"}
        </Button>
      </form>

      {/* Outside the login form because HTML does not allow a form inside a form. */}
      {state?.needsConfirmation && state.email ? (
        <ResendConfirmationForm email={state.email} />
      ) : null}
    </div>
  )
}
