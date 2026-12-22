import "server-only"

import type { SendResult } from "@/lib/email/send"
import type { HeldRole } from "@/lib/reminders/eligibility"
import type { createAdminClient } from "@/lib/supabase/admin"

export type Admin = ReturnType<typeof createAdminClient>

export type Tally = { sent: number; failed: number }

/** Unwraps a query, so that a database error fails the section instead of looking empty. */
export async function rows<T>(
  query: PromiseLike<{ data: T[] | null; error: { message: string } | null }>
) {
  const { data, error } = await query
  if (error) throw new Error(error.message)
  return data ?? []
}

export async function profilesById(admin: Admin, ids: string[]) {
  if (!ids.length) return new Map<string, { full_name: string | null; email: string | null }>()
  const profiles = await rows(
    admin.from("profiles").select("id, full_name, email").in("id", [...new Set(ids)])
  )
  return new Map(profiles.map((p) => [p.id, p]))
}

export async function activeRolesByUser(admin: Admin, userIds: string[]) {
  const byUser = new Map<string, HeldRole[]>()
  if (!userIds.length) return byUser
  const roles = await rows(
    admin
      .from("user_roles")
      .select("user_id, role, chapter_id")
      .eq("status", "active")
      .in("user_id", [...new Set(userIds)])
  )
  for (const role of roles) {
    byUser.set(role.user_id, [...(byUser.get(role.user_id) ?? []), role])
  }
  return byUser
}

const BATCH_SIZE = 4

/**
 * Sends a few at a time, which is quick without flooding the mail service.
 * A null result means there was nobody to send to.
 */
export async function sendInBatches<T>(
  items: T[],
  send: (item: T) => Promise<(SendResult | null)[]>
): Promise<Tally> {
  const tally = { sent: 0, failed: 0 }
  for (let i = 0; i < items.length; i += BATCH_SIZE) {
    const results = await Promise.all(items.slice(i, i + BATCH_SIZE).map(send))
    for (const result of results.flat()) {
      if (result) tally[result.sent ? "sent" : "failed"]++
    }
  }
  return tally
}
