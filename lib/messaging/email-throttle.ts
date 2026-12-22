const MINUTE = 60_000

/**
 * Whether a new message is worth an email. Someone who was told about this
 * conversation in the last ten minutes and hasn't opened it already has one
 * waiting, and someone reading it right now doesn't need one.
 */
export function shouldEmailAbout(
  notifications: { created_at: string; read_at: string | null }[],
  now = Date.now()
) {
  return !notifications.some(({ created_at, read_at }) =>
    read_at
      ? now - Date.parse(read_at) < 2 * MINUTE
      : now - Date.parse(created_at) < 10 * MINUTE
  )
}
