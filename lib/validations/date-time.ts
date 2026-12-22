import { z } from "zod"
import { parseLocalDateTime } from "@/lib/format/date"

/** A date and time from a datetime-local field, read as our local time. */
export const localDateTime = (message: string) =>
  z.string({ error: message }).transform((value, ctx) => {
    const date = parseLocalDateTime(value)
    if (date) return date
    ctx.addIssue({ code: "custom", message })
    return z.NEVER
  })

export const hoursBetween = (start: Date, end: Date) =>
  (end.getTime() - start.getTime()) / 3_600_000
