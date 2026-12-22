import { z } from "zod"
import { AUDIT_ACTIONS } from "@/types/enums"

export const auditLogNoteSchema = z.object({
  summary: z
    .string({ error: "Write a note first." })
    .trim()
    .min(5, { error: "Write at least 5 characters." })
    .max(2000, { error: "Keep the note under 2,000 characters." }),
})

export const auditLogFilterSchema = z.object({
  action: z.enum(AUDIT_ACTIONS).optional(),
  limit: z.number().int().min(1).max(200).default(50),
  offset: z.number().int().min(0).default(0),
})

export type AuditLogFilters = z.input<typeof auditLogFilterSchema>
