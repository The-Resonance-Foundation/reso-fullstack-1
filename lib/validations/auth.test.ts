import { describe, expect, it } from "vitest"
import { emailOnlySchema, parentSignupSchema } from "@/lib/validations/auth"

const signup = {
  fullName: "Parent Name",
  email: "parent@example.com",
  password: "password123",
  chapterId: "f31ac17b-8f3c-4c1f-9ecb-ef5d3ccc87db",
  consent: "on",
}

describe("emailOnlySchema", () => {
  it("tidies a typed email", () => {
    expect(emailOnlySchema.parse({ email: " Parent@Example.com " }).email).toBe(
      "parent@example.com"
    )
  })
})

describe("parentSignupSchema", () => {
  it("accepts a complete sign-up", () => {
    expect(parentSignupSchema.safeParse(signup).success).toBe(true)
  })

  it("needs the terms accepted", () => {
    expect(parentSignupSchema.safeParse({ ...signup, consent: undefined }).success).toBe(false)
  })
})
