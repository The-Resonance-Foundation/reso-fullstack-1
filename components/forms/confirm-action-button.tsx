"use client"

import { runAction, type ActionFields } from "@/components/forms/run-action"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"

type ConfirmActionButtonProps = Omit<React.ComponentProps<typeof ConfirmDialog>, "onConfirm"> & {
  action: Parameters<typeof runAction>[0]
  fields: ActionFields
}

/** A button that asks first, then runs a server action and reports the result. */
export function ConfirmActionButton({ action, fields, ...dialog }: ConfirmActionButtonProps) {
  return <ConfirmDialog {...dialog} onConfirm={() => runAction(action, fields)} />
}
