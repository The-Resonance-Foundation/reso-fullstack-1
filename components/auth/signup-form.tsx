"use client"

import Link from "next/link"
import { signupParent, signupStaff } from "@/app/actions/auth"
import { FormError } from "@/components/auth/form-error"
import { ResendConfirmationForm } from "@/components/auth/resend-confirmation-form"
import { TurnstileWidget } from "@/components/auth/turnstile-widget"
import { FormFieldError } from "@/components/forms/form-field-error"
import { NativeSelect } from "@/components/forms/native-select"
import { useFormAction } from "@/components/forms/use-form-action"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { Chapter } from "@/types/database"
import type { SignupType } from "@/lib/validations/auth"
import { routes } from "@/lib/routes"

type SignupFormProps = {
  variant: SignupType
  chapters?: Chapter[]
}

/** The confirmation is much shorter than the form, so it can appear above the screen. */
const bringIntoView = (element: HTMLElement | null) =>
  element?.scrollIntoView({ block: "center" })

export function SignupForm({ variant, chapters = [] }: SignupFormProps) {
  const { state, pending, onSubmit } = useFormAction(
    variant === "parent" ? signupParent : signupStaff,
    { quiet: true }
  )

  if (state?.success && state.email) {
    return (
      <div
        ref={bringIntoView}
        className="space-y-3 rounded-lg border border-primary/20 bg-primary/5 p-4 text-sm"
      >
        <p role="status" className="font-medium text-foreground">
          {state.message}
        </p>
        <p className="text-muted-foreground">
          If it hasn&apos;t arrived in a few minutes, check your spam folder, then send it
          again.
        </p>
        <ResendConfirmationForm email={state.email} />
      </div>
    )
  }

  const isParent = variant === "parent"

  return (
    <form method="post" onSubmit={onSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="fullName">Full name</Label>
        <Input id="fullName" name="fullName" autoComplete="name" required />
        <FormFieldError errors={state?.errors?.fullName} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input id="email" name="email" type="email" autoComplete="email" required />
        <FormFieldError errors={state?.errors?.email} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="phone">Phone (optional)</Label>
        <Input id="phone" name="phone" type="tel" autoComplete="tel" />
        <FormFieldError errors={state?.errors?.phone} />
      </div>

      {isParent ? (
        <div className="space-y-2">
          <Label htmlFor="chapterId">Chapter</Label>
          {chapters.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No chapters available yet. Please contact us to enroll.
            </p>
          ) : (
            <>
              <NativeSelect id="chapterId" name="chapterId" required defaultValue="">
                <option value="" disabled>
                  Select your chapter
                </option>
                {chapters.map((chapter) => (
                  <option key={chapter.id} value={chapter.id}>
                    {chapter.name}
                    {chapter.city ? ` (${chapter.city}, ${chapter.state})` : ""}
                  </option>
                ))}
              </NativeSelect>
              <FormFieldError errors={state?.errors?.chapterId} />
            </>
          )}
        </div>
      ) : null}

      <div className="space-y-2">
        <Label htmlFor="password">Password</Label>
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

      {isParent ? (
        <p className="text-xs text-muted-foreground">
          One parent login can manage multiple students in your household. After
          confirming your email, add each student from the portal for chapter review.
        </p>
      ) : (
        <p className="text-xs text-muted-foreground">
          After confirming your email, log in to submit tutor, officer, or volunteer
          applications from your dashboard.
        </p>
      )}

      <div className="space-y-2">
        <label className="flex items-start gap-2 text-sm text-muted-foreground">
          <input
            type="checkbox"
            name="consent"
            required
            className="mt-0.5 h-4 w-4 shrink-0 rounded border-border accent-primary"
          />
          <span>
            I agree to the{" "}
            <Link href={routes.terms} className="text-primary hover:underline" target="_blank">
              Terms of Service
            </Link>{" "}
            and{" "}
            <Link href={routes.privacy} className="text-primary hover:underline" target="_blank">
              Privacy Policy
            </Link>
            .
          </span>
        </label>
        <FormFieldError errors={state?.errors?.consent} />
      </div>

      <FormError state={state} />
      <TurnstileWidget resetSignal={state} />

      <Button
        type="submit"
        className="w-full"
        disabled={pending || (isParent && chapters.length === 0)}
      >
        {pending
          ? "Creating account..."
          : isParent
            ? "Create Parent Account"
            : "Create Account"}
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href={routes.auth.login} className="text-primary hover:underline">
          Log in
        </Link>
      </p>
    </form>
  )
}
