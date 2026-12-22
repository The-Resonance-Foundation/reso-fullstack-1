import { parseLocalDateTime, weekdayOf } from "@/lib/format/date"

/** Calendar-day rules for reminders, all in our own time zone. */

const DAY_MS = 86_400_000

const asUtcMidnight = (day: string) => Date.parse(`${day}T00:00:00Z`)

/** "2026-01-31" plus 1 is "2026-02-01". */
export const addDays = (day: string, count: number) =>
  new Date(asUtcMidnight(day) + count * DAY_MS).toISOString().slice(0, 10)

/** The moments a day starts and ends, for querying timestamps with >= and <. */
export function dayRange(day: string) {
  const startOf = (key: string) => parseLocalDateTime(`${key}T00:00`)!.toISOString()
  return { from: startOf(day), to: startOf(addDays(day, 1)) }
}

export const isDigestDay = (day: string) => (asUtcMidnight(day) / DAY_MS) % 3 === 0

export const isNudgeDay = (day: string) => weekdayOf(day) === 1
