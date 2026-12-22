import "server-only"

import { randomUUID } from "node:crypto"
import type { User } from "@supabase/supabase-js"
import { confirmLinkUrl } from "@/lib/config/url"
import { sendAccountExistsEmail } from "@/lib/email/account-exists"
import { sendPasswordResetEmail } from "@/lib/email/password-reset"
import type { SendResult } from "@/lib/email/send"
import { sendSignupConfirmationEmail } from "@/lib/email/signup-confirmation"
import { createAdminClient } from "@/lib/supabase/admin"

/*
 * These emails go out through Resend, not Supabase. Callers run them after
 * responding and give the same answer every time, so nobody can use a form to
 * find out who has an account.
 */

const COOL_DOWN_MS = 60_000

type Account = { user: User; fullName: string }

async function findAccount(email: string): Promise<Account | null> {
  const admin = createAdminClient()
  const { data: profiles, error } = await admin
    .from("profiles")
    .select("id, full_name")
    .eq("email", email)
  if (error) throw error

  for (const profile of profiles) {
    // profiles.email is not proof of who owns a row; the login's address is.
    const { data } = await admin.auth.admin.getUserById(profile.id)
    if (data.user?.email === email) return { user: data.user, fullName: profile.full_name }
  }
  return null
}

const isRecent = (time: string | undefined) =>
  Boolean(time) && Date.now() - Date.parse(time!) < COOL_DOWN_MS

/** Supabase stamps recovery_sent_at for both kinds of link made below. */
const wasJustEmailed = ({ user }: Account) => isRecent(user.recovery_sent_at)

/**
 * "signup" keeps the password chosen when signing up; "magiclink" clears it on
 * an unconfirmed account, so follow that one with /set-password. Both create
 * missing users, so only call this for an account that was found.
 */
async function createLink(type: "recovery" | "magiclink" | "signup", email: string, next: string) {
  const { data, error } = await createAdminClient().auth.admin.generateLink(
    // Supabase asks for a password here but doesn't change the existing one.
    type === "signup" ? { type, email, password: randomUUID() } : { type, email }
  )
  if (error) throw error
  return confirmLinkUrl({ tokenHash: data.properties.hashed_token, type, next })
}

function logFailure(result: SendResult) {
  if (!result.sent) console.error("account email not sent", result.reason)
}

async function sendConfirmation(email: string, confirmLink: string) {
  logFailure(await sendSignupConfirmationEmail({ to: email, confirmLink }))
}

/**
 * Whoever set the password on an unconfirmed account may not own the address,
 * so the owner picks a new one.
 */
async function confirmWithNewPassword(email: string, account: Account) {
  if (wasJustEmailed(account)) return
  await sendConfirmation(email, await createLink("magiclink", email, "/set-password"))
}

export async function sendPasswordReset(email: string) {
  const account = await findAccount(email)
  if (!account || wasJustEmailed(account)) return
  logFailure(
    await sendPasswordResetEmail({
      to: email,
      fullName: account.fullName,
      resetLink: await createLink("recovery", email, "/set-password"),
    })
  )
}

/** A new confirmation link, for people who have not confirmed yet. */
export async function resendConfirmation(email: string) {
  const account = await findAccount(email)
  if (!account || account.user.email_confirmed_at) return
  await confirmWithNewPassword(email, account)
}

/** After a sign-up: a confirmation link, or a note to someone who already has an account. */
export async function sendSignupEmail(email: string) {
  const account = await findAccount(email)
  if (!account) return
  if (account.user.email_confirmed_at) {
    logFailure(await sendAccountExistsEmail({ to: email, fullName: account.fullName }))
  } else if (isRecent(account.user.created_at) && !wasJustEmailed(account)) {
    await sendConfirmation(email, await createLink("signup", email, "/dashboard"))
  } else {
    await confirmWithNewPassword(email, account)
  }
}
