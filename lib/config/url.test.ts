import { afterEach, describe, expect, it, vi } from "vitest"
import { confirmLinkUrl, getAuthBaseUrl } from "@/lib/config/url"

afterEach(() => vi.unstubAllEnvs())

describe("confirmLinkUrl", () => {
  it("carries the token, its type and where to go next", () => {
    const url = confirmLinkUrl({ tokenHash: "abc", type: "recovery", next: "/set-password" })
    expect(url).toContain("/auth/confirm?token_hash=abc&type=recovery&next=%2Fset-password")
  })
})

describe("getAuthBaseUrl", () => {
  it("defaults to localhost in development", () => {
    vi.stubEnv("NODE_ENV", "development")
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", undefined)
    expect(getAuthBaseUrl()).toBe("http://localhost:3000")
  })
})
