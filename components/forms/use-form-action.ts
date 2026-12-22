"use client"

import { useActionState, useRef, useTransition } from "react"
import { toastResult } from "@/components/forms/run-action"
import type { ActionState } from "@/lib/actions/state"

type FormAction<S extends ActionState> = (
  state: Awaited<S>,
  formData: FormData
) => S | Promise<S>

/**
 * Runs a server action from a form and reports the result as a toast.
 *
 *   const { state, pending, onSubmit } = useFormAction(createEvent, { onSuccess: close })
 *   <form onSubmit={onSubmit}>
 *
 * Using onSubmit rather than the form's `action` keeps what someone typed when
 * the server finds a problem; React clears the form after every `action`.
 */
export function useFormAction<S extends ActionState>(
  action: FormAction<S>,
  { onSuccess, quiet }: { onSuccess?: (state: Awaited<S>) => void; quiet?: boolean } = {}
) {
  const [pending, startTransition] = useTransition()
  const form = useRef<HTMLFormElement>(null)

  // Reported here and not in an effect: the refreshed page often no longer has
  // this form on it, and its effects would never run.
  const [state, dispatch] = useActionState(async (previous: Awaited<S>, data: FormData) => {
    const result = (await action(previous, data)) as Awaited<S>
    if (!quiet) toastResult(result)
    if (result?.success) {
      form.current?.reset()
      onSuccess?.(result)
    }
    return result
  }, undefined as Awaited<S>)

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    form.current = event.currentTarget
    const submitter = (event.nativeEvent as SubmitEvent).submitter
    const data = new FormData(event.currentTarget, submitter)
    startTransition(() => dispatch(data))
  }

  return { state, pending, onSubmit }
}
