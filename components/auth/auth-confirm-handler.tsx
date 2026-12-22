"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { FormError } from "@/components/auth/form-error"
import { Button } from "@/components/ui/button"
import { LINK_EXPIRED } from "@/lib/auth/error-messages"
import { routes } from "@/lib/routes"
import { getSupabaseOrThrow } from "@/lib/supabase/client"

type Tokens = { access_token: string; refresh_token: string }
type LinkState = "checking" | "expired" | "signed-in" | Tokens

/**
 * A crafted link could carry somebody else's tokens, so these links never
 * replace a session and never act without a press of the button.
 */
async function readLink(): Promise<LinkState> {
  const params = new URLSearchParams(window.location.hash.slice(1))
  const access_token = params.get("access_token")
  const refresh_token = params.get("refresh_token")
  if (!access_token || !refresh_token) return "expired"

  const { data } = await getSupabaseOrThrow().auth.getSession()
  return data.session ? "signed-in" : { access_token, refresh_token }
}

/** Invites sent before emailed links changed keep their tokens in the URL hash. */
export function AuthConfirmHandler({ next }: { next: string }) {
  const router = useRouter()
  const [link, setLink] = useState<LinkState>("checking")
  const [pending, setPending] = useState(false)

  useEffect(() => {
    void readLink().then(setLink)
  }, [])

  async function signIn(tokens: Tokens) {
    setPending(true)
    const { error } = await getSupabaseOrThrow().auth.setSession(tokens)
    if (error) {
      setPending(false)
      setLink("expired")
      return
    }
    router.replace(next)
  }

  if (link === "checking") {
    return <p className="text-sm text-muted-foreground">Checking your link...</p>
  }
  if (link === "expired") {
    return <FormError state={{ message: LINK_EXPIRED, linkExpired: true }} />
  }
  if (link === "signed-in") {
    return (
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">
          You are already signed in. To use this link for another account, log out first,
          then open it again.
        </p>
        <Button asChild className="w-full">
          <Link href={routes.portal.dashboard}>Go to the portal</Link>
        </Button>
      </div>
    )
  }
  return (
    <Button className="w-full" disabled={pending} onClick={() => signIn(link)}>
      {pending ? "One moment..." : "Continue"}
    </Button>
  )
}
