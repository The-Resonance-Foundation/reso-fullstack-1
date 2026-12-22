"use client"

import { setPassword } from "@/app/actions/auth"
import { FormError } from "@/components/auth/form-error"
import { FormFieldError } from "@/components/forms/form-field-error"
import { useFormAction } from "@/components/forms/use-form-action"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export function SetPasswordForm() {
  const { state, pending, onSubmit } = useFormAction(setPassword, { quiet: true })

  return (
    <form method="post" onSubmit={onSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="password">New password</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          aria-describedby="password-hint"
          required
        />
        <p id="password-hint" className="text-xs text-muted-foreground">
          At least 8 characters.
        </p>
        <FormFieldError errors={state?.errors?.password} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="confirmPassword">Confirm password</Label>
        <Input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
        />
        <FormFieldError errors={state?.errors?.confirmPassword} />
      </div>

      <FormError state={state} />

      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Saving..." : "Save password and continue"}
      </Button>
    </form>
  )
}
