"use server"

import { z } from "zod"
import type { ActionState } from "@/lib/actions/state"
import { canWriteAuditLogs } from "@/lib/auth/permissions"
import { verifySession } from "@/lib/auth/session"
import { revalidateAdminPaths } from "@/lib/portal/revalidate"
import { getServerClientOrThrow } from "@/lib/supabase/server"
import { auditLogNoteSchema } from "@/lib/validations/audit-logs"

export async function createAuditLogNote(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await verifySession()
  if (!(await canWriteAuditLogs())) {
    return { message: "Only board members and program administrators can add notes." }
  }
  const parsed = auditLogNoteSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors }

  const supabase = await getServerClientOrThrow()
  const { error } = await supabase.from("audit_logs").insert({
    actor_user_id: user.id,
    action: "audit_note",
    entity_type: "audit_log",
    entity_id: null,
    chapter_id: null,
    summary: parsed.data.summary,
    metadata: {},
  })
  if (error) {
    console.error("createAuditLogNote", error.message)
    return { message: "The note was not saved. Please try again." }
  }

  revalidateAdminPaths()
  return { success: true, message: "Note added." }
}
