import "server-only"

import { cache } from "react"
import { canViewAuditLogs, canViewDonations } from "@/lib/auth/permissions"
import { verifySession } from "@/lib/auth/session"
import { getProfilesById } from "@/lib/data/profiles"
import { getServerClientOrThrow } from "@/lib/supabase/server"
import { auditLogFilterSchema, type AuditLogFilters } from "@/lib/validations/audit-logs"
import type { AuditLog } from "@/types/database"
import type { AuditAction } from "@/types/enums"

/** Donations are the board's business, so program administrators don't see them. */
export const DONATION_ACTIONS: AuditAction[] = [
  "donation_received",
  "donation_refunded",
  "donation_reversed",
  "donation_manual",
]

async function attachActorNames(rows: AuditLog[]): Promise<AuditLog[]> {
  const profiles = await getProfilesById(rows.map((row) => row.actor_user_id))
  return rows.map((row) => ({
    ...row,
    actor_name: row.actor_user_id
      ? (profiles.get(row.actor_user_id)?.full_name ?? "Staff")
      : "System",
  }))
}

export const getAuditLogsForAdmin = cache(
  async (filters: AuditLogFilters = {}): Promise<AuditLog[]> => {
    await verifySession()
    if (!(await canViewAuditLogs())) return []
    const parsed = auditLogFilterSchema.safeParse(filters)
    if (!parsed.success) return []

    const { action, limit, offset } = parsed.data
    const supabase = await getServerClientOrThrow()
    let query = supabase
      .from("audit_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .order("id")
      .range(offset, offset + limit - 1)
    if (!(await canViewDonations())) {
      query = query.not("action", "in", `(${DONATION_ACTIONS.join(",")})`)
    }
    if (action) query = query.eq("action", action)

    const { data, error } = await query
    if (error) {
      console.error("getAuditLogsForAdmin", error.message)
      return []
    }
    return attachActorNames((data ?? []) as AuditLog[])
  }
)
