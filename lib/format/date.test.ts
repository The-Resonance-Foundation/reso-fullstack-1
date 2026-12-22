import { describe, expect, it } from "vitest"
import {
  dateKey,
  formatDateOnly,
  formatTime,
  hourAfter,
  parseLocalDateTime,
  toLocalInputValue,
  weekdayOf,
} from "./date"

describe("portal dates", () => {
  it("reads typed times as Central, in winter and summer", () => {
    expect(parseLocalDateTime("2027-01-05T16:30")?.toISOString()).toBe("2027-01-05T22:30:00.000Z")
    expect(parseLocalDateTime("2027-07-05T16:30")?.toISOString()).toBe("2027-07-05T21:30:00.000Z")
  })

  it("handles the day the clocks change", () => {
    expect(parseLocalDateTime("2027-03-14T01:30")?.toISOString()).toBe("2027-03-14T07:30:00.000Z")
    expect(parseLocalDateTime("2027-03-14T09:00")?.toISOString()).toBe("2027-03-14T14:00:00.000Z")
    expect(parseLocalDateTime("2027-11-07T09:00")?.toISOString()).toBe("2027-11-07T15:00:00.000Z")
  })

  it("shows the time that was typed", () => {
    expect(formatTime(parseLocalDateTime("2027-01-05T16:30")!)).toBe("4:30 PM")
  })

  it("rejects anything that is not a date and time", () => {
    expect(parseLocalDateTime("")).toBeNull()
    expect(parseLocalDateTime("2027-13-40T10:00")).toBeNull()
    expect(parseLocalDateTime("2027-02-31T10:00")).toBeNull()
    expect(parseLocalDateTime("2027-03-14T02:30")).toBeNull()
  })

  it("puts a stored time back into a form field", () => {
    expect(toLocalInputValue("2027-01-05T22:30:00.000Z")).toBe("2027-01-05T16:30")
    expect(toLocalInputValue("2027-07-06T03:00:00.000Z")).toBe("2027-07-05T22:00")
    expect(parseLocalDateTime(toLocalInputValue("2027-07-05T05:00:00.000Z"))?.toISOString()).toBe(
      "2027-07-05T05:00:00.000Z"
    )
  })

  it("suggests an end one hour after the start", () => {
    expect(hourAfter("2027-01-05T16:30")).toBe("2027-01-05T17:30")
    expect(hourAfter("2027-01-05T23:15")).toBe("2027-01-06T00:15")
    expect(hourAfter("")).toBe("")
  })

  it("keeps calendar dates on their own day", () => {
    expect(formatDateOnly("2027-01-05")).toBe("Jan 5, 2027")
    expect(weekdayOf("2027-01-05")).toBe(2)
    expect(dateKey("2027-01-06T03:00:00Z")).toBe("2027-01-05")
  })
})
