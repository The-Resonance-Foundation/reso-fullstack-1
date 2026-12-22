/**
 * Every date in the portal is shown and entered in the foundation's own time
 * zone. The server runs in UTC, so nothing here may rely on the local zone.
 */
export const TIME_ZONE = "America/Chicago"

const formatter = (options: Intl.DateTimeFormatOptions, timeZone = TIME_ZONE) =>
  new Intl.DateTimeFormat("en-US", { timeZone, ...options })

const DATE = formatter({ month: "short", day: "numeric", year: "numeric" })
const PLAIN_DATE = formatter({ month: "short", day: "numeric", year: "numeric" }, "UTC")
const TIME = formatter({ hour: "numeric", minute: "2-digit" })
const PLAIN_TIME = formatter({ hour: "numeric", minute: "2-digit" }, "UTC")
const DATE_TIME = formatter({
  weekday: "short",
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
})
const PARTS = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  hourCycle: "h23",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
})

const LONG_DAY = formatter({ weekday: "long", month: "long", day: "numeric" })

type DateInput = string | number | Date

/** Jan 5, 2026 */
export const formatDate = (value: DateInput) => DATE.format(new Date(value))

/** Monday, January 5 */
export const formatLongDay = (value: DateInput = Date.now()) => LONG_DAY.format(new Date(value))

/** Jan 5, 2026, for a calendar date with no time ("2026-01-05"). */
export const formatDateOnly = (value: string) =>
  PLAIN_DATE.format(new Date(`${value.slice(0, 10)}T00:00:00Z`))

/** 4:30 PM */
export const formatTime = (value: DateInput) => TIME.format(new Date(value))

/** 4:30 PM, for a plain clock time ("16:30:00"). */
export const formatClock = (time: string) =>
  PLAIN_TIME.format(new Date(`1970-01-01T${time.slice(0, 5)}:00Z`))

/** Mon, Jan 5, 4:30 PM */
export const formatDateTime = (value: DateInput) => DATE_TIME.format(new Date(value))

/** Mon, Jan 5, 4:30 PM to 5:15 PM, with the second date too when the days differ. */
export const formatTimeRange = (start: DateInput, end: DateInput) =>
  `${formatDateTime(start)} to ${
    dateKey(start) === dateKey(end) ? formatTime(end) : formatDateTime(end)
  }`

function partsOf(date: Date) {
  const parts: Record<string, string> = {}
  for (const { type, value } of PARTS.formatToParts(date)) parts[type] = value
  return parts
}

/** Today's (or any moment's) calendar date in our time zone: "2026-01-05". */
export function dateKey(value: DateInput = Date.now()) {
  const p = partsOf(new Date(value))
  return `${p.year}-${p.month}-${p.day}`
}

/** "3m ago", "2h ago", "5d ago": compact relative timestamps for feeds. */
export function timeAgo(iso: string, now: Date = new Date()): string {
  const then = new Date(iso).getTime()
  if (Number.isNaN(then)) return ""
  const seconds = Math.max(0, Math.floor((now.getTime() - then) / 1000))
  if (seconds < 60) return "just now"
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`
  const weeks = Math.floor(days / 7)
  if (weeks < 5) return `${weeks}w ago`
  return formatDate(iso)
}

export const hasPassed = (iso: string) => new Date(iso).getTime() <= Date.now()

/** The value a datetime-local field needs to show a stored time: "2026-01-05T16:30". */
export function toLocalInputValue(value: DateInput) {
  const p = partsOf(new Date(value))
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`
}

/** 0 for Sunday, for a calendar date like "2026-01-05". */
export const weekdayOf = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay()

/**
 * Reads what someone typed ("2026-01-05T16:30") as our local time. Returns
 * null when it isn't a real date and time.
 */
export function parseLocalDateTime(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value)) return null
  const asUtc = Date.parse(`${value.slice(0, 16)}:00Z`)
  if (Number.isNaN(asUtc)) return null

  const offsetAt = (time: number) => {
    const p = partsOf(new Date(time))
    return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - time
  }
  // Second pass settles times close to a daylight-saving change.
  const guess = asUtc - offsetAt(asUtc)
  const date = new Date(asUtc - offsetAt(guess))
  // Feb 31 rolls over to March, and 2:30 AM is skipped when clocks go forward.
  return toLocalInputValue(date) === value.slice(0, 16) ? date : null
}

/** One hour after a time from a datetime-local input, in the same form. */
export function hourAfter(value: string) {
  const start = parseLocalDateTime(value)
  return start ? toLocalInputValue(start.getTime() + 60 * 60 * 1000) : ""
}
