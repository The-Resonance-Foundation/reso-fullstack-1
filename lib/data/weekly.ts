import { dateKey, weekdayOf } from "@/lib/format/date"
import { addDays } from "@/lib/reminders/days"

/** The Sunday a calendar date's week starts on. */
export const startOfWeek = (day: string) => addDays(day, -weekdayOf(day))

/** The start of each of the last few weeks, oldest first, ending with this one. */
export const recentWeeks = (today: string, count: number) =>
  Array.from({ length: count }, (_, i) => addDays(startOfWeek(today), (i + 1 - count) * 7))

/** How many moments fall in each week. */
export function countByWeek(moments: string[], weeks: string[]) {
  const counts = new Map(weeks.map((week) => [week, 0]))
  for (const moment of moments) {
    const week = startOfWeek(dateKey(moment))
    const count = counts.get(week)
    if (count !== undefined) counts.set(week, count + 1)
  }
  return [...counts].map(([weekStart, count]) => ({ weekStart, count }))
}
