import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { SetPasswordForm } from "@/components/auth/set-password-form"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { getSession } from "@/lib/auth/session"

export const metadata: Metadata = {
  title: "Set Your Password",
  description: "Choose a password for your Resonance Foundation account.",
}

export default async function SetPasswordPage() {
  const user = await getSession()
  if (!user) redirect("/login?error=link_expired")

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="text-2xl">Set your password</CardTitle>
        <CardDescription>
          This is the password for {user.email}. Saving it signs you out everywhere else.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <SetPasswordForm />
      </CardContent>
    </Card>
  )
}
