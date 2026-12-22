import { describe, expect, it } from "vitest"
import { countByWeek, recentWeeks, startOfWeek } from "@/lib/data/weekly"

describe("startOfWeek", () => {
  it("starts on Sunday", () => {
    expect(startOfWeek("2026-01-04")).toBe("2026-01-04")
    expect(startOfWeek("2026-01-10")).toBe("2026-01-04")
    expect(startOfWeek("2026-01-01")).toBe("2025-12-28")
  })
})

describe("countByWeek", () => {
  it("counts a late Saturday lesson in the week it happened here", () => {
    const weeks = recentWeeks("2026-01-14", 2)
    expect(weeks).toEqual(["2026-01-04", "2026-01-11"])
    // 9 PM on Saturday, January 10 in Texas is already Sunday in UTC.
    expect(countByWeek(["2026-01-11T03:00:00Z", "2026-01-13T22:00:00Z"], weeks)).toEqual([
      { weekStart: "2026-01-04", count: 1 },
      { weekStart: "2026-01-11", count: 1 },
    ])
  })

  it("leaves out moments from other weeks", () => {
    expect(countByWeek(["2025-06-01T12:00:00Z"], ["2026-01-04"])).toEqual([
      { weekStart: "2026-01-04", count: 0 },
    ])
  })
})
