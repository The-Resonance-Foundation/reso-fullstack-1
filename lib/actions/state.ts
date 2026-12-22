import type { ZodError } from "zod"

/** What every form action returns. */
export type ActionState =
  | {
      message?: string
      success?: boolean
      errors?: Record<string, string[] | undefined>
    }
  | undefined

/** A failed check as field errors, plus the first one as the message to show. */
export function invalidForm(error: ZodError): ActionState {
  return { errors: error.flatten().fieldErrors, message: error.issues[0]?.message }
}
