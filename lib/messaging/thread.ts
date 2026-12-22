import type { ThreadMessage } from "@/lib/data/messages"
import { dateKey, formatDate } from "@/lib/format/date"

/** A message on its way to the server, or one that didn't get there. */
export type PendingMessage = { key: string; body: string; error: string | null }

/** The messages known so far, and the member's own that are not saved yet. */
type ThreadState = { live: ThreadMessage[]; pending: PendingMessage[] }

export type ThreadEvent =
  | { type: "loaded"; messages: ThreadMessage[] }
  | { type: "received"; message: ThreadMessage; mine: boolean }
  | { type: "changed"; message: ThreadMessage }
  | { type: "sending"; key: string; body: string }
  | { type: "sent"; key: string; message: ThreadMessage }
  | { type: "failed"; key: string; error: string }
  | { type: "discarded"; key: string }

const without = (pending: PendingMessage[], key: string | undefined) =>
  pending.filter((message) => message.key !== key)

export function threadReducer({ live, pending }: ThreadState, event: ThreadEvent): ThreadState {
  switch (event.type) {
    case "loaded":
      return { live: mergeMessages(live, event.messages), pending }
    case "changed":
      return { live: mergeMessages(live, [event.message]), pending }
    case "received": {
      // Our own message often arrives here before the send has finished.
      const own = event.mine
        ? pending.find((p) => !p.error && p.body === event.message.body)
        : undefined
      return {
        live: mergeMessages(live, [event.message]),
        pending: own ? without(pending, own.key) : pending,
      }
    }
    case "sending":
      return {
        live,
        pending: [
          ...without(pending, event.key),
          { key: event.key, body: event.body, error: null },
        ],
      }
    case "sent":
      return {
        live: mergeMessages(live, [event.message]),
        pending: without(pending, event.key),
      }
    case "failed":
      return {
        live,
        pending: pending.map((p) => (p.key === event.key ? { ...p, error: event.error } : p)),
      }
    case "discarded":
      return { live, pending: without(pending, event.key) }
  }
}

/** Joins two lists, oldest first, each message once. A deletion always wins. */
export function mergeMessages(first: ThreadMessage[], second: ThreadMessage[]) {
  const byId = new Map(first.map((message) => [message.id, message]))
  for (const message of second) {
    const known = byId.get(message.id)
    byId.set(message.id, {
      ...message,
      deleted_at: message.deleted_at ?? known?.deleted_at ?? null,
    })
  }
  return [...byId.values()].sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at))
}

export type MessageGroup = { senderId: string; messages: ThreadMessage[] }
type MessageDay = { key: string; label: string; groups: MessageGroup[] }

const GROUP_GAP = 5 * 60_000

function dayLabel(day: string, time: string, now: number) {
  if (day === dateKey(now)) return "Today"
  if (day === dateKey(now - 24 * 60 * 60_000)) return "Yesterday"
  return formatDate(time)
}

/** Splits messages by day, then into runs one person wrote within minutes. */
export function groupByDay(messages: ThreadMessage[], now = Date.now()): MessageDay[] {
  const days: MessageDay[] = []
  let previous: ThreadMessage | undefined
  for (const message of messages) {
    const key = dateKey(message.created_at)
    let day = days.at(-1)
    if (day?.key !== key) {
      day = { key, label: dayLabel(key, message.created_at, now), groups: [] }
      days.push(day)
    }
    const group = day.groups.at(-1)
    const continues =
      group &&
      previous?.sender_id === message.sender_id &&
      Date.parse(message.created_at) - Date.parse(previous.created_at) < GROUP_GAP
    if (continues) group.messages.push(message)
    else day.groups.push({ senderId: message.sender_id, messages: [message] })
    previous = message
  }
  return days
}
