import { describe, expect, it } from "vitest"
import { addStudentSchema } from "@/lib/validations/students"

const student = {
  studentName: "Maya Cruz",
  chapterId: "f31ac17b-8f3c-4c1f-9ecb-ef5d3ccc87db",
  instrument: "Violin",
  consentsAccepted: "on",
}
const accepts = (changes: Record<string, unknown>) =>
  addStudentSchema.safeParse({ ...student, ...changes }).success

describe("addStudentSchema", () => {
  it("accepts a complete enrollment", () => {
    expect(accepts({})).toBe(true)
  })

  it("asks for a last name", () => {
    expect(accepts({ studentName: "Maya" })).toBe(false)
  })

  it("requires the consents", () => {
    expect(accepts({ consentsAccepted: null })).toBe(false)
  })

  it("limits how much can be typed", () => {
    expect(accepts({ instrument: "v".repeat(101) })).toBe(false)
  })
})
