import type { Metadata } from "next"
import { AuthConfirmHandler } from "@/components/auth/auth-confirm-handler"
import { EmailLinkForm } from "@/components/auth/email-link-form"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { safeNext } from "@/lib/auth/safe-next"
import { getSession } from "@/lib/auth/session"
import { emailLinkSchema, type EmailLinkType } from "@/lib/validations/auth"

export const metadata: Metadata = {
  title: "Continue to the Portal",
  robots: { index: false },
}

const CONFIRM_EMAIL = {
  title: "Confirm your email",
  description: "One press and your account is ready.",
  label: "Confirm my email",
}

const COPY: Record<EmailLinkType, typeof CONFIRM_EMAIL> = {
  magiclink: CONFIRM_EMAIL,
  signup: CONFIRM_EMAIL,
  email: CONFIRM_EMAIL,
  email_change: CONFIRM_EMAIL,
  recovery: {
    title: "Choose a new password",
    description: "Continue, then type the password you want to use from now on.",
    label: "Continue",
  },
  invite: {
    title: "Welcome",
    description: "Continue to choose a password for your new account.",
    label: "Continue",
  },
}

export default async function AuthConfirmPage({
  searchParams,
}: {
  searchParams: Promise<{ token_hash?: string; type?: string; next?: string }>
}) {
  const params = await searchParams
  const next = safeNext(params.next, "/set-password")
  const link = emailLinkSchema.safeParse({ tokenHash: params.token_hash, type: params.type })
  const session = await getSession()
  const copy = link.success
    ? COPY[link.data.type]
    : { title: "Continue to the portal", description: "Finish signing in to your account." }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="text-2xl">{copy.title}</CardTitle>
        <CardDescription>{copy.description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {link.success ? (
          <>
            {session ? (
              <p className="text-sm text-muted-foreground">
                You are signed in as {session.email}. This link signs you in to the account it
                was sent to.
              </p>
            ) : null}
            <EmailLinkForm {...link.data} next={next} label={COPY[link.data.type].label} />
          </>
        ) : (
          <AuthConfirmHandler next={next} />
        )}
      </CardContent>
    </Card>
  )
}
