"use client"

import { openEmailLink } from "@/app/actions/auth"
import { FormError } from "@/components/auth/form-error"
import { useFormAction } from "@/components/forms/use-form-action"
import { Button } from "@/components/ui/button"

/** Emailed links wait for this button, so mail scanners can't use them up. */
export function EmailLinkForm({
  tokenHash,
  type,
  next,
  label,
}: {
  tokenHash: string
  type: string
  next: string
  label: string
}) {
  const { state, pending, onSubmit } = useFormAction(openEmailLink, { quiet: true })

  return (
    <form method="post" onSubmit={onSubmit} className="space-y-4">
      <input type="hidden" name="tokenHash" value={tokenHash} />
      <input type="hidden" name="type" value={type} />
      <input type="hidden" name="next" value={next} />
      <FormError state={state} />
      <Button type="submit" className="w-full" disabled={pending || state?.linkExpired}>
        {pending ? "One moment..." : label}
      </Button>
    </form>
  )
}
