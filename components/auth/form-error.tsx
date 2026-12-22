import Link from "next/link"
import { routes } from "@/lib/routes"
import type { AuthFormState } from "@/lib/validations/auth"

/** The problem with the last try, read out by screen readers. */
export function FormError({ state }: { state: AuthFormState }) {
  if (!state?.message || state.success) return null
  return (
    <p role="alert" className="text-sm text-destructive">
      {state.message}{" "}
      {state.linkExpired ? (
        <Link href={routes.auth.forgotPassword} className="font-medium underline">
          Send me a new link
        </Link>
      ) : null}
    </p>
  )
}
