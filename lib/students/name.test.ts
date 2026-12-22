import { describe, expect, it } from "vitest"
import { splitStudentName } from "@/lib/students/name"

describe("splitStudentName", () => {
  it("splits first and last names", () => {
    expect(splitStudentName(" Ada  Lovelace ")).toEqual({
      first_name: "Ada",
      last_name: "Lovelace",
    })
  })

  it("keeps every word after the first in the last name", () => {
    expect(splitStudentName("Maya de la Cruz").last_name).toBe("de la Cruz")
  })

  it("leaves the last name empty when only one name is given", () => {
    expect(splitStudentName("Maya")).toEqual({ first_name: "Maya", last_name: "" })
  })
})
