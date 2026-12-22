import { z } from "zod"
import { dateKey, parseLocalDateTime } from "@/lib/format/date"

/** Noon in our time zone, so a calendar date reads the same wherever it's shown. */
export const noonOn = (date: string) => parseLocalDateTime(`${date}T12:00`)

function isRealDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const noon = noonOn(value)
  // February 30 parses, but as March 2.
  return noon !== null && dateKey(noon) === value
}

/** A calendar date that already happened, today included. */
export const pastDate = z
  .string({ error: "Enter a date." })
  .refine(isRealDate, { error: "Enter a real date.", abort: true })
  .refine((value) => value >= "2000-01-01", { error: "Check the year." })
  .refine((value) => value <= dateKey(), { error: "The date can't be in the future." })
