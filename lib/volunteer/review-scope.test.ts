import { describe, expect, it } from "vitest"
import { hourReviewScope } from "@/lib/volunteer/review-scope"

describe("hourReviewScope", () => {
  it("gives organization-wide hours to the board only", () => {
    expect(hourReviewScope([{ role: "board_of_director", chapter_id: null }])).toBe("everything")
    expect(hourReviewScope([{ role: "program_administrator", chapter_id: null }])).toBe("chapters")
  })

  it("keeps presidents to the chapters they lead", () => {
    expect(
      hourReviewScope([
        { role: "chapter_president", chapter_id: "a" },
        { role: "tutor", chapter_id: "b" },
      ])
    ).toEqual(["a"])
  })

  it("gives nothing to anyone else", () => {
    expect(hourReviewScope([{ role: "chapter_officer", chapter_id: "a" }])).toEqual([])
  })
})
