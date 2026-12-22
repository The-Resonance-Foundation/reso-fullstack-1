import { describe, expect, it } from "vitest"
import { nextApplicantStages, roleForApplicant } from "@/lib/auth/applicant-roles"
import { APPLICANT_STAGES } from "@/types/enums"

describe("roleForApplicant", () => {
  it("gives tutors and volunteers their own role, whatever else they ask for", () => {
    expect(roleForApplicant({ type: "tutor", requested_role: "board_of_director" })).toBe("tutor")
    expect(roleForApplicant({ type: "volunteer", requested_role: null })).toBe("volunteer")
  })

  it("uses the requested role for officers", () => {
    expect(roleForApplicant({ type: "officer", requested_role: "chapter_president" })).toBe(
      "chapter_president"
    )
    expect(roleForApplicant({ type: "officer", requested_role: null })).toBe("chapter_officer")
  })

  it("refuses roles the application form never offers", () => {
    expect(roleForApplicant({ type: "officer", requested_role: "board_of_director" })).toBeNull()
    expect(roleForApplicant({ type: "officer", requested_role: "tutor" })).toBeNull()
  })
})

describe("nextApplicantStages", () => {
  it("never offers accepted, active or rejected, which need a decision", () => {
    const offered = APPLICANT_STAGES.flatMap(nextApplicantStages)
    expect(new Set(offered)).toEqual(new Set(["applied", "alumni"]))
  })
})
