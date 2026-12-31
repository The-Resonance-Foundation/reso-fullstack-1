import { describe, expect, it } from "vitest"
import { isPrivatePath } from "./private-paths"

describe("isPrivatePath", () => {
  it("covers the portal and every sign-in page", () => {
    for (const path of ["/dashboard", "/dashboard/messages/1", "/login", "/signup", "/auth/confirm", "/set-password", "/forgot-password"]) {
      expect(isPrivatePath(path), path).toBe(true)
    }
  })

  it("leaves the public pages counted", () => {
    for (const path of ["/", "/donate", "/join", "/enroll", "/authors"]) {
      expect(isPrivatePath(path), path).toBe(false)
    }
  })
})
