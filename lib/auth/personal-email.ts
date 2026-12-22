import "server-only"

import { createHash, randomBytes } from "node:crypto"
import { createAdminClient } from "@/lib/supabase/admin"

/*
 * A personal address gets copies of portal mail, so it only counts once its
 * owner presses the link sent there. The request waits in the login's
 * app_metadata, which only the server can write.
 */

const DAY_MS = 24 * 60 * 60 * 1000
const MAX_PER_DAY = 5

type PersonalEmailRequest = {
  email: string
  /** Null once used or cancelled. */
  tokenHash: string | null
  /** When links were sent in the last day; the newest one is still good. */
  sentAt: number[]
}

const hash = (token: string) => createHash("sha256").update(token).digest("hex")

async function getRequest(userId: string) {
  const { data } = await createAdminClient().auth.admin.getUserById(userId)
  const request = data.user?.app_metadata.personal_email as PersonalEmailRequest | undefined
  return { user: data.user, request }
}

async function saveRequest(userId: string, request: PersonalEmailRequest) {
  const { error } = await createAdminClient().auth.admin.updateUserById(userId, {
    app_metadata: { personal_email: request },
  })
  if (error) throw error
}

/**
 * Returns the token to email, or null when this account has asked too often
 * today. Requests made at the same moment share a sendKey, so only one is sent.
 */
export async function requestPersonalEmail(userId: string, email: string) {
  const { request } = await getRequest(userId)
  const sentAt = (request?.sentAt ?? []).filter((time) => Date.now() - time < DAY_MS)
  if (sentAt.length >= MAX_PER_DAY) return null

  const token = randomBytes(32).toString("base64url")
  await saveRequest(userId, { email, tokenHash: hash(token), sentAt: [...sentAt, Date.now()] })
  return { token, sendKey: `personal-email/${userId}/${request?.sentAt.at(-1) ?? 0}` }
}

export async function cancelPersonalEmailRequest(userId: string) {
  const { request } = await getRequest(userId)
  if (request?.tokenHash) await saveRequest(userId, { ...request, tokenHash: null })
}

/** Uses up the token. Returns both addresses, or null when the link no longer works. */
export async function confirmPersonalEmail(userId: string, token: string) {
  const { user, request } = await getRequest(userId)
  const isCurrent =
    request?.tokenHash === hash(token) && Date.now() - request.sentAt.at(-1)! < DAY_MS
  if (!user || !request || !isCurrent) return null

  const { error } = await createAdminClient()
    .from("profiles")
    .update({ notification_email: request.email })
    .eq("id", userId)
  if (error) throw error

  await saveRequest(userId, { ...request, tokenHash: null })
  return { personalEmail: request.email, accountEmail: user.email }
}
