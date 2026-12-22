import { describe, expect, it } from "vitest"
import { streakEndingOn } from "./streak"

describe("practice streak", () => {
  it("counts back until a missed day, across months and clock changes", () => {
    const days = ["2027-03-15", "2027-03-14", "2027-03-14", "2027-03-13", "2027-03-11"]
    expect(streakEndingOn("2027-03-15", days)).toBe(3)
    expect(streakEndingOn("2027-03-01", ["2027-03-01", "2027-02-28"])).toBe(2)
  })

  it("is zero when the last day has no practice", () => {
    expect(streakEndingOn("2027-03-15", ["2027-03-14"])).toBe(0)
  })
})
