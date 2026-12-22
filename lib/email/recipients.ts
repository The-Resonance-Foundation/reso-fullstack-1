import "server-only"

import { createAdminClient } from "@/lib/supabase/admin"

/** Test accounts use a fake domain. Never hand those to Resend. */
export function isDeliverable(email: string | null | undefined): email is string {
  return Boolean(email && !email.toLowerCase().endsWith("@resonance.test"))
}

/**
 * Every portal email goes to the address on file AND to the member's personal
 * notification address when they have set one. Callers keep addressing people
 * by their account email; this expands that list right before the send, so a
 * new email sender never has to remember the rule.
 *
 * profiles.email is not proof of who owns a row, so the extra address is added
 * only when the account really signs in with the address being written to.
 *
 * Failures are swallowed: a lookup problem must degrade to "delivered to the
 * account email only", never to a dropped notification.
 */
export async function expandRecipients(
  emails: (string | null | undefined)[]
): Promise<string[]> {
  const primary = [...new Set(emails.filter(isDeliverable).map((e) => e.trim()))]
  if (primary.length === 0) return []

  try {
    const admin = createAdminClient()
    const { data } = await admin
      .from("profiles")
      .select("id, email, notification_email")
      .not("notification_email", "is", null)
      .in("email", primary)

    const extras = await Promise.all(
      (data ?? []).map(async (row) => {
        const { data: account } = await admin.auth.admin.getUserById(row.id)
        const signsInWithIt =
          account.user?.email?.toLowerCase() === row.email?.toLowerCase()
        return signsInWithIt ? row.notification_email : null
      })
    )

    return [...new Set([...primary, ...extras.filter(isDeliverable)])]
  } catch (error) {
    console.error("expandRecipients", error)
    return primary
  }
}
