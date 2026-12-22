import { describe, expect, it } from "vitest"
import { addDays, dayRange, isDigestDay, isNudgeDay } from "@/lib/reminders/days"
import { canStillAttend } from "@/lib/reminders/eligibility"

describe("reminder days", () => {
  it("steps across months and years", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01")
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28")
  })

  it("covers a whole Central day", () => {
    expect(dayRange("2026-01-05")).toEqual({
      from: "2026-01-05T06:00:00.000Z",
      to: "2026-01-06T06:00:00.000Z",
    })
  })

  it("handles the days the clocks change", () => {
    const hours = (day: string) => {
      const { from, to } = dayRange(day)
      return (Date.parse(to) - Date.parse(from)) / 3_600_000
    }
    expect(hours("2026-03-08")).toBe(23)
    expect(hours("2026-11-01")).toBe(25)
  })

  it("leaves no gap or overlap between days", () => {
    expect(dayRange("2026-03-08").to).toBe(dayRange("2026-03-09").from)
  })

  it("runs the digest every third day and the nudge on Mondays", () => {
    const week = Array.from({ length: 9 }, (_, i) => addDays("2026-01-05", i))
    expect(week.filter(isDigestDay)).toHaveLength(3)
    expect(week.filter(isNudgeDay)).toEqual(["2026-01-05", "2026-01-12"])
  })
})

describe("canStillAttend", () => {
  const member = [{ role: "student_parent" as const, chapter_id: "a" }]

  it("keeps a chapter event to that chapter and organization admins", () => {
    expect(canStillAttend(member, "a")).toBe(true)
    expect(canStillAttend(member, "b")).toBe(false)
    expect(canStillAttend([{ role: "board_of_director", chapter_id: null }], "b")).toBe(true)
  })

  it("leaves out people with no active role", () => {
    expect(canStillAttend([], null)).toBe(false)
    expect(canStillAttend(member, null)).toBe(true)
  })
})
