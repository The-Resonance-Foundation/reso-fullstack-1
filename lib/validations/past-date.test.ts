import { afterEach, describe, expect, it, vi } from "vitest"
import { noonOn, pastDate } from "@/lib/validations/past-date"

const accepts = (value: unknown) => pastDate.safeParse(value).success

describe("pastDate", () => {
  afterEach(() => vi.useRealTimers())

  it("goes by the Central calendar, not the server's", () => {
    vi.useFakeTimers()
    // 8 PM on December 1 in Dallas, already December 2 in UTC.
    vi.setSystemTime(new Date("2026-12-02T02:00:00Z"))
    expect(accepts("2026-12-01")).toBe(true)
    expect(accepts("2026-12-02")).toBe(false)
  })

  it("refuses dates that don't exist or were mistyped", () => {
    for (const value of ["2026-02-30", "2026-13-01", "0026-12-01", "yesterday", "", null]) {
      expect(accepts(value)).toBe(false)
    }
  })

  it("stores noon Central in winter and summer", () => {
    expect(noonOn("2026-12-01")?.toISOString()).toBe("2026-12-01T18:00:00.000Z")
    expect(noonOn("2026-07-01")?.toISOString()).toBe("2026-07-01T17:00:00.000Z")
  })
})
