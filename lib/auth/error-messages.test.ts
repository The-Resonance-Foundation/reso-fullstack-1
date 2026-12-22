import { AuthApiError, AuthSessionMissingError } from "@supabase/supabase-js"
import { describe, expect, it, vi } from "vitest"
import { LINK_EXPIRED, authErrorMessage, isExpiredLink, loginNotice } from "./error-messages"

const apiError = (code: string) => new AuthApiError("raw server text", 400, code)

describe("authErrorMessage", () => {
  it("explains a wrong password", () => {
    expect(authErrorMessage(apiError("invalid_credentials"))).toContain("do not match")
  })

  it("never shows the server's own text", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {})
    expect(authErrorMessage(apiError("unexpected_failure"))).not.toContain("raw server text")
    expect(log).toHaveBeenCalled()
    log.mockRestore()
  })

  it("treats a used link and a missing session as expired", () => {
    expect(authErrorMessage(apiError("otp_expired"))).toBe(LINK_EXPIRED)
    expect(isExpiredLink(new AuthSessionMissingError())).toBe(true)
    expect(isExpiredLink(apiError("weak_password"))).toBe(false)
  })
})

describe("loginNotice", () => {
  it("shows text only for known codes", () => {
    expect(loginNotice("link_expired")).toContain(LINK_EXPIRED)
    expect(loginNotice("Call 555-0100 to unlock")).toBeNull()
    expect(loginNotice("constructor")).toBeNull()
    expect(loginNotice(null)).toBeNull()
  })
})
