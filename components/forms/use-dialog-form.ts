"use client"

import { useState } from "react"
import { useFormAction } from "@/components/forms/use-form-action"

/**
 * useFormAction for a form inside a FormDialog. Saving closes the dialog, and
 * opening it again starts without the last attempt's errors.
 *
 *   const { dialog, state, pending, onSubmit } = useDialogForm(createEvent)
 *   <FormDialog {...dialog} title="Create an event" ...>
 */
export function useDialogForm(
  action: Parameters<typeof useFormAction>[0],
  { onSuccess }: { onSuccess?: () => void } = {}
) {
  const [open, setOpen] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const form = useFormAction(action, {
    onSuccess: () => {
      setOpen(false)
      onSuccess?.()
    },
  })

  return {
    dialog: {
      open,
      onOpenChange: (next: boolean) => {
        setOpen(next)
        setSubmitted(false)
      },
    },
    state: submitted ? form.state : undefined,
    pending: form.pending,
    onSubmit: (event: React.FormEvent<HTMLFormElement>) => {
      setSubmitted(true)
      form.onSubmit(event)
    },
  }
}
