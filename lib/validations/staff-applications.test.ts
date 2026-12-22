import { describe, expect, it } from "vitest"
import { staffApplicationSchema } from "@/lib/validations/staff-applications"

const chapterId = "f31ac17b-8f3c-4c1f-9ecb-ef5d3ccc87db"
const accepts = (application: Record<string, unknown>) =>
  staffApplicationSchema.safeParse(application).success

describe("staffApplicationSchema", () => {
  it("needs a chapter and an instrument from tutors", () => {
    expect(accepts({ type: "tutor", chapterId, instrument: "Cello" })).toBe(true)
    expect(accepts({ type: "tutor", instrument: "Cello" })).toBe(false)
    expect(accepts({ type: "tutor", chapterId })).toBe(false)
  })

  it("ties chapter positions to a chapter and corporate ones to none", () => {
    const officer = { type: "officer", requestedRole: "chapter_officer" }
    const corporate = { type: "officer", requestedRole: "corporate_officer" }
    expect(accepts({ ...officer, chapterId })).toBe(true)
    expect(accepts(officer)).toBe(false)
    expect(accepts(corporate)).toBe(true)
    expect(accepts({ ...corporate, chapterId })).toBe(false)
  })

  it("refuses roles the form doesn't offer", () => {
    expect(accepts({ type: "officer", requestedRole: "board_of_director" })).toBe(false)
    expect(accepts({ type: "student", chapterId })).toBe(false)
  })

  it("limits the message", () => {
    expect(accepts({ type: "volunteer", chapterId, message: "a".repeat(2001) })).toBe(false)
  })
})
