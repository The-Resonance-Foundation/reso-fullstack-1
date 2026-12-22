import { toast } from "sonner"
import type { ActionState } from "@/lib/actions/state"

/** A list value is sent as one entry per item under the same name. */
export type ActionFields = Record<string, string | string[]>

type FormAction = (state: undefined, formData: FormData) => Promise<ActionState>

export function toFormData(fields: ActionFields) {
  const formData = new FormData()
  for (const [name, value] of Object.entries(fields)) {
    for (const item of [value].flat()) formData.append(name, item)
  }
  return formData
}

/** Reports the result of an action called directly, outside a form. */
export function toastResult(result: ActionState) {
  if (!result?.message) return
  if (result.success) toast.success(result.message)
  else toast.error(result.message)
}

/** Calls a form action from a button and reports the result. */
export async function runAction(action: FormAction, fields: ActionFields) {
  toastResult(await action(undefined, toFormData(fields)))
}
