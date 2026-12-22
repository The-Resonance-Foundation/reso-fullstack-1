import { describe, expect, it } from "vitest"
import { sumVolunteerHours, volunteerHourDateRange } from "@/lib/volunteer/totals"

describe("volunteer hour helpers", () => {
  it("adds up hours", () => {
    expect(sumVolunteerHours([{ hours: 2 }, { hours: 1.5 }])).toBe(3.5)
  })

  it("finds the first and last day, whatever the order", () => {
    expect(
      volunteerHourDateRange([
        { activity_date: "2026-06-10" },
        { activity_date: "2026-06-01" },
        { activity_date: "2026-06-15" },
      ])
    ).toEqual({ start: "2026-06-01", end: "2026-06-15" })
  })
})
