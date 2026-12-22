import { describe, expect, it } from "vitest"
import type { ThreadMessage } from "@/lib/data/messages"
import {
  groupByDay,
  mergeMessages,
  threadReducer,
  type ThreadEvent,
} from "@/lib/messaging/thread"

const message = (id: string, time: string, sender = "me", body = id): ThreadMessage => ({
  id,
  conversation_id: "c",
  sender_id: sender,
  body,
  created_at: time,
  deleted_at: null,
})

const run = (...events: ThreadEvent[]) => events.reduce(threadReducer, { live: [], pending: [] })
const saved = message("1", "2026-01-05T18:00:00Z", "me", "Hello")

describe("threadReducer", () => {
  it("shows a sent message once, whichever answer comes first", () => {
    const sending: ThreadEvent = { type: "sending", key: "k", body: "Hello" }
    const sent: ThreadEvent = { type: "sent", key: "k", message: saved }
    const received: ThreadEvent = { type: "received", message: saved, mine: true }
    for (const order of [[sent, received], [received, sent]]) {
      expect(run(sending, ...order)).toEqual({ live: [saved], pending: [] })
    }
  })

  it("matches two identical messages one at a time", () => {
    const state = run(
      { type: "sending", key: "k1", body: "Hello" },
      { type: "sending", key: "k2", body: "Hello" },
      { type: "received", message: saved, mine: true }
    )
    expect(state.pending.map((p) => p.key)).toEqual(["k2"])
  })

  it("keeps the text of a message that failed, and can send it again", () => {
    const failed = run(
      { type: "sending", key: "k", body: "Hello" },
      { type: "failed", key: "k", error: "No connection" }
    )
    expect(failed.pending).toEqual([{ key: "k", body: "Hello", error: "No connection" }])
    const again = threadReducer(failed, { type: "sending", key: "k", body: "Hello" })
    expect(again.pending).toEqual([{ key: "k", body: "Hello", error: null }])
  })

  it("ignores a failure for a message that turned out to be saved", () => {
    const state = run(
      { type: "sending", key: "k", body: "Hello" },
      { type: "received", message: saved, mine: true },
      { type: "failed", key: "k", error: "No connection" }
    )
    expect(state).toEqual({ live: [saved], pending: [] })
  })
})

describe("mergeMessages", () => {
  it("sorts, removes repeats and never undoes a deletion", () => {
    const early = message("0", "2026-01-05T17:00:00Z")
    const deleted = { ...saved, deleted_at: "2026-01-05T19:00:00Z" }
    expect(mergeMessages([saved, deleted], [early])).toEqual([early, deleted])
    expect(mergeMessages([deleted], [saved])).toEqual([deleted])
  })
})

describe("groupByDay", () => {
  it("splits by day in Central time and by gaps between messages", () => {
    const days = groupByDay(
      [
        message("1", "2026-01-05T05:59:00Z"),
        message("2", "2026-01-05T06:01:00Z"),
        message("3", "2026-01-05T06:02:00Z"),
        message("4", "2026-01-05T06:03:00Z", "you"),
        message("5", "2026-01-05T06:20:00Z", "you"),
      ],
      Date.parse("2026-01-05T18:00:00Z")
    )
    expect(days.map((day) => day.label)).toEqual(["Yesterday", "Today"])
    expect(days[1].groups.map((g) => g.messages.map((m) => m.id))).toEqual([
      ["2", "3"],
      ["4"],
      ["5"],
    ])
  })
})
