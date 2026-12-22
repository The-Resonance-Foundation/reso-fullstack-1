import { timeAgo } from "@/lib/format/date"

/** "5m ago". The minute can tick over between the server and the browser, which is fine. */
export function TimeAgo({ at }: { at: string }) {
  return (
    <time dateTime={at} suppressHydrationWarning>
      {timeAgo(at)}
    </time>
  )
}
