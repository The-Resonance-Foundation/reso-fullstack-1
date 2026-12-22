import type { Metadata } from "next"
import { PersonalEmailForm } from "@/components/auth/personal-email-form"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export const metadata: Metadata = {
  title: "Confirm Your Email Address",
  robots: { index: false },
}

export default async function PersonalEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ user?: string; token?: string }>
}) {
  const { user = "", token = "" } = await searchParams

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="text-2xl">Get portal emails here?</CardTitle>
        <CardDescription>
          A member of The Resonance Foundation asked us to send copies of their portal emails
          to this address.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <PersonalEmailForm user={user} token={token} />
      </CardContent>
    </Card>
  )
}
