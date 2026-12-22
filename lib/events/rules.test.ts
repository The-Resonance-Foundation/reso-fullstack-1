import { describe, expect, it } from "vitest"
import { canChangeEventStatus, remainingEventCapacity } from "./rules"

describe("events", () => {
  it("counts the spots left", () => {
    expect(remainingEventCapacity(10, 7)).toBe(3)
    expect(remainingEventCapacity(10, 12)).toBe(0)
    expect(remainingEventCapacity(null, 7)).toBeNull()
  })

  it("never reopens an event that is over or cancelled", () => {
    expect(canChangeEventStatus("draft", "published")).toBe(true)
    expect(canChangeEventStatus("published", "cancelled")).toBe(true)
    expect(canChangeEventStatus("published", "draft")).toBe(false)
    expect(canChangeEventStatus("draft", "completed")).toBe(false)
    expect(canChangeEventStatus("cancelled", "published")).toBe(false)
    expect(canChangeEventStatus("completed", "published")).toBe(false)
  })
})
