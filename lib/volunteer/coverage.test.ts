import { describe, expect, it } from "vitest"
import { isSuperseded, uncoveredHours } from "@/lib/volunteer/coverage"

const cert = (id: string, created_at: string, source_hour_ids: string[]) => ({
  id,
  created_at,
  source_hour_ids,
})

describe("uncoveredHours", () => {
  it("leaves out hours an earlier certificate counted", () => {
    const hours = [{ id: "a" }, { id: "b" }, { id: "c" }]
    expect(uncoveredHours(hours, [cert("1", "2026-01-01", ["a", "b"])])).toEqual([{ id: "c" }])
    expect(uncoveredHours(hours, [])).toEqual(hours)
  })
})

describe("isSuperseded", () => {
  const first = cert("1", "2026-01-01T10:00:00", ["a"])
  const second = cert("2", "2026-01-01T10:00:01", ["a", "b"])

  it("keeps only the older of two certificates for the same hours", () => {
    expect(isSuperseded(first, [first, second])).toBe(false)
    expect(isSuperseded(second, [first, second])).toBe(true)
  })

  it("allows certificates for different hours", () => {
    expect(isSuperseded(cert("3", "2026-01-02", ["c"]), [first, second])).toBe(false)
  })
})
