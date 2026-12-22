import { describe, expect, it } from "vitest"
import { safeNext } from "./safe-next"

describe("safeNext", () => {
  it("keeps paths on this site", () => {
    expect(safeNext("/dashboard/lessons?tab=1#x")).toBe("/dashboard/lessons?tab=1#x")
  })

  it.each([
    "https://evil.test",
    "//evil.test",
    "/\\evil.test",
    "/\t/evil.test",
    "/.//evil.test/x",
    "/a/..//evil.test",
    "/%2e//evil.test",
    "@evil.test",
    "javascript:alert(1)",
    "",
    null,
  ])("falls back for %j", (next) => {
    expect(safeNext(next)).toBe("/dashboard")
  })
})
