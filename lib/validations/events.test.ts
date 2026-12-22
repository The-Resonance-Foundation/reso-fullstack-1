import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { eventSchema } from "./events"

const recital = {
  title: "Spring recital",
  startsAt: "2027-04-22T18:00",
  endsAt: "2027-04-22T20:00",
  status: "published",
}
const fails = (changes: object) => !eventSchema.safeParse({ ...recital, ...changes }).success

describe("event form", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date("2027-01-10T12:00:00Z") })
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it("reads the times as Central", () => {
    const event = eventSchema.parse(recital)
    expect(event.startsAt.toISOString()).toBe("2027-04-22T23:00:00.000Z")
    expect(event.capacity).toBeUndefined()
  })

  it("turns away impossible dates", () => {
    expect(fails({ endsAt: "2027-04-22T17:00" })).toBe(true)
    expect(fails({ endsAt: "2027-05-22T20:00" })).toBe(true)
    expect(fails({ startsAt: "2027-02-30T18:00" })).toBe(true)
    expect(fails({ startsAt: "2026-04-22T18:00", endsAt: "2026-04-22T20:00" })).toBe(true)
  })

  it("takes only whole, positive capacities and open statuses", () => {
    expect(eventSchema.parse({ ...recital, capacity: "40" }).capacity).toBe(40)
    for (const capacity of ["0", "-3", "2.5", "lots"]) expect(fails({ capacity })).toBe(true)
    expect(fails({ status: "completed" })).toBe(true)
  })
})
